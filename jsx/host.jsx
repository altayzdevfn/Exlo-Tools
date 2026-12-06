/*  ============================================================
    EXLO TOOLS  -  After Effects host engine (ExtendScript / ES3)
    (c) 2026 Exlo. All rights reserved. Made by altayz.
    Every tool is one function in T. The panel calls
    ExloTools.run("toolId", { ...options }) and gets back
    "OK|message" or "ERR|message".
    ============================================================ */

var ExloTools = (function () {
    var T = {};
    var lastGlass = null;

    /* ---------------------------------------------------------- helpers */

    function activeComp() {
        var c = app.project ? app.project.activeItem : null;
        if (!c || !(c instanceof CompItem)) throw new Error("Open a composition first.");
        return c;
    }

    function selectedLayers(comp, required) {
        var s = comp.selectedLayers;
        if (required && (!s || s.length === 0)) throw new Error("Select at least one layer.");
        return s;
    }

    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function bool(v, d) { return (v === undefined || v === null) ? d : (v === true || v === "true" || v === 1); }

    function hex(h, fallback) {
        if (!h || typeof h !== "string") return fallback || [1, 1, 1];
        h = h.replace("#", "");
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
    }

    // Unique layer name in the comp: "Base 1", "Base 2"...
    function uniqueName(comp, base) {
        var i = 1, name;
        while (true) {
            name = base + " " + i;
            var found = false;
            for (var l = 1; l <= comp.numLayers; l++) { if (comp.layer(l).name === name) { found = true; break; } }
            if (!found) return name;
            i++;
        }
    }

    function fx(layer, matchName, name) {
        var e = layer.property("ADBE Effect Parade").addProperty(matchName);
        if (name) e.name = name;
        return e;
    }

    // Set an effect parameter, trying several identifiers (matchName / index / display name)
    function setP(effect, ids, value, expr) {
        for (var i = 0; i < ids.length; i++) {
            try {
                var p = effect.property(ids[i]);
                if (p) {
                    if (value !== undefined && value !== null) p.setValue(value);
                    if (expr) p.expression = expr;
                    return p;
                }
            } catch (e) { }
        }
        return null;
    }

    function slider(layer, name, value) {
        var e = fx(layer, "ADBE Slider Control", name);
        e.property(1).setValue(value);
        return e;
    }
    function colorCtrl(layer, name, rgb) {
        var e = fx(layer, "ADBE Color Control", name);
        e.property(1).setValue(rgb);
        return e;
    }
    function checkbox(layer, name, on) {
        var e = fx(layer, "ADBE Checkbox Control", name);
        e.property(1).setValue(on ? 1 : 0);
        return e;
    }

    function addSolid(comp, name, rgb, adjustment) {
        var l = comp.layers.addSolid(rgb || [1, 1, 1], name, comp.width, comp.height, comp.pixelAspect, comp.duration);
        if (adjustment) l.adjustmentLayer = true;
        return l;
    }

    // Build a rounded-rect shape layer. opts: {name,w,h,r,fill,fillOpacity,stroke,strokeWidth,strokeOpacity,offset,ctrl}
    function roundedRect(comp, o) {
        var l = comp.layers.addShape();
        l.name = o.name;
        var root = l.property("ADBE Root Vectors Group");
        var grp = root.addProperty("ADBE Vector Group");
        grp.name = "Rect";
        var rect = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Rect");
        rect.property("ADBE Vector Rect Size").setValue([o.w, o.h]);
        rect.property("ADBE Vector Rect Roundness").setValue(o.r);
        if (o.ctrl) {
            var c = 'var c=thisComp.layer("' + o.ctrl + '");';
            rect.property("ADBE Vector Rect Size").expression = c + '[c.effect("Width")("Slider"), c.effect("Height")("Slider")];';
            rect.property("ADBE Vector Rect Roundness").expression = c + 'Math.min(c.effect("Corner Radius")("Slider"), Math.min(c.effect("Width")("Slider"), c.effect("Height")("Slider"))/2);';
        }
        if (o.fill) {
            var f = l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
            f.property("ADBE Vector Fill Color").setValue(o.fill);
            f.property("ADBE Vector Fill Opacity").setValue(o.fillOpacity === undefined ? 100 : o.fillOpacity);
            if (o.fillExpr) f.property("ADBE Vector Fill Color").expression = o.fillExpr;
            if (o.fillOpacityExpr) f.property("ADBE Vector Fill Opacity").expression = o.fillOpacityExpr;
        }
        if (o.stroke) {
            var s = l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
            s.property("ADBE Vector Stroke Color").setValue(o.stroke);
            s.property("ADBE Vector Stroke Width").setValue(o.strokeWidth || 2);
            s.property("ADBE Vector Stroke Opacity").setValue(o.strokeOpacity === undefined ? 100 : o.strokeOpacity);
            if (o.strokeExpr) s.property("ADBE Vector Stroke Width").expression = o.strokeExpr;
        }
        if (o.offset) {
            l.property("ADBE Root Vectors Group").property(1).property("ADBE Vector Transform Group")
                .property("ADBE Vector Position").setValue(o.offset);
        }
        return l;
    }

    function setMatte(layer, matte) {
        // AE 2023+ (any layer can be a matte) with fallback to legacy "matte directly above"
        if (typeof layer.setTrackMatte === "function") {
            layer.setTrackMatte(matte, TrackMatteType.ALPHA);
        } else {
            matte.moveBefore(layer);
            layer.trackMatteType = TrackMatteType.ALPHA;
        }
        matte.enabled = false;
    }

    function startOfComp(layer, comp) {
        layer.startTime = 0;
        layer.inPoint = 0;
        layer.outPoint = comp.duration;
    }

    // Ease every key of a property
    function easeKeys(prop, inInf, outInf) {
        var dims = 1;
        if (!prop.isSpatial && prop.value instanceof Array) dims = prop.value.length;
        if (prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL || prop.propertyValueType === PropertyValueType.TwoD_SPATIAL) dims = 1;
        for (var k = 1; k <= prop.numKeys; k++) easeKey(prop, k, inInf, outInf, dims);
    }
    function easeKey(prop, k, inInf, outInf, dims) {
        if (!dims) {
            dims = 1;
            if (!prop.isSpatial && prop.value instanceof Array) dims = prop.value.length;
        }
        var ei = [], eo = [];
        for (var d = 0; d < dims; d++) { ei.push(new KeyframeEase(0, inInf)); eo.push(new KeyframeEase(0, outInf)); }
        try {
            prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER);
            prop.setTemporalEaseAtKey(k, ei, eo);
        } catch (e) { }
    }

    function eachSelectedProperty(comp, cb) {
        var layers = selectedLayers(comp, true), n = 0;
        for (var i = 0; i < layers.length; i++) {
            var props = layers[i].selectedProperties;
            for (var j = 0; j < props.length; j++) {
                var p = props[j];
                if (p.propertyType === PropertyType.PROPERTY) { if (cb(p, layers[i]) !== false) n++; }
            }
        }
        if (n === 0) throw new Error("Select one or more properties (e.g. Position, Scale) in the timeline.");
        return n;
    }

    function ellipseShape(cx, cy, rx, ry) {
        var k = 0.5523, s = new Shape();
        s.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
        s.inTangents = [[-rx * k, 0], [0, -ry * k], [rx * k, 0], [0, ry * k]];
        s.outTangents = [[rx * k, 0], [0, ry * k], [-rx * k, 0], [0, -ry * k]];
        s.closed = true;
        return s;
    }

    /* ---------------------------------------------------------- CREATE */

    // Core glass builder: used by Liquid Glass, Frosted Glass and Glass Pill
    function buildGlass(o, label) {
        var comp = activeComp();
        var w = num(o.width, 600), h = num(o.height, 360);
        var r = num(o.radius, 60), blur = num(o.blur, 25), refr = num(o.refraction, 35);
        var tint = hex(o.tint, [1, 1, 1]), tintOp = num(o.tintOpacity, 8);
        var rimOp = num(o.rim, 80), shadowOp = num(o.shadow, 30);
        var ctrlName = uniqueName(comp, label + " CTRL");
        var tag = ctrlName.replace(" CTRL", "");
        var C = 'var c=thisComp.layer("' + ctrlName + '");';

        // 1. drop shadow (bottom)
        var shadow = roundedRect(comp, { name: tag + " Shadow", w: w, h: h, r: r, fill: [0, 0, 0], fillOpacity: 100, offset: [0, h * 0.06], ctrl: ctrlName });
        var sb = fx(shadow, "ADBE Gaussian Blur 2");
        setP(sb, ["ADBE Gaussian Blur 2-0001", 1], 45);
        setP(sb, ["ADBE Gaussian Blur 2-0003", 3], 0);
        shadow.property("ADBE Transform Group").property("ADBE Opacity").setValue(shadowOp);
        shadow.property("ADBE Transform Group").property("ADBE Opacity").expression = C + 'c.effect("Shadow")("Slider");';

        // 2. adjustment layer: refraction + blur + light lift
        var adj = addSolid(comp, tag + " Refraction", [1, 1, 1], true);
        if (refr > 0) {
            var oc = fx(adj, "ADBE Optics Compensation", "Refraction");
            setP(oc, ["ADBE Optics Compensation-0001", 1], refr, C + 'c.effect("Refraction")("Slider");');
            setP(oc, ["ADBE Optics Compensation-0004", 4], null, C + 'c.toComp(c.anchorPoint);');
            setP(oc, ["ADBE Optics Compensation-0005", 5], 1);
        }
        var gb = fx(adj, "ADBE Gaussian Blur 2", "Frost");
        setP(gb, ["ADBE Gaussian Blur 2-0001", 1], blur, C + 'c.effect("Blur")("Slider");');
        setP(gb, ["ADBE Gaussian Blur 2-0003", 3], 1);
        try {
            var vib = fx(adj, "ADBE Vibrance", "Vibrance");
            setP(vib, ["ADBE Vibrance-0001", 1], 25);
            setP(vib, ["ADBE Vibrance-0002", 2], 10);
        } catch (e1) { }
        var bc = fx(adj, "ADBE Brightness & Contrast 2", "Light");
        setP(bc, ["ADBE Brightness & Contrast 2-0001", 1], 8);

        // 3. matte (sits above the adjustment layer)
        var matte = roundedRect(comp, { name: tag + " Matte", w: w, h: h, r: r, fill: [1, 1, 1], ctrl: ctrlName });
        setMatte(adj, matte);

        // 4. tint body
        var body = roundedRect(comp, {
            name: tag + " Tint", w: w, h: h, r: r, fill: tint, fillOpacity: 100, ctrl: ctrlName,
            fillExpr: C + 'c.effect("Tint Color")("Color");'
        });
        // inner sheen: a soft white gradient from the top
        try {
            var ramp = fx(body, "ADBE Ramp", "Sheen");
            setP(ramp, ["ADBE Ramp-0001", 1], null, 'var c=thisComp.layer("' + ctrlName + '");fromCompToSurface(toComp([0, -c.effect("Height")("Slider")/2]));');
            setP(ramp, ["ADBE Ramp-0002", 2], [1, 1, 1, 1]);
            setP(ramp, ["ADBE Ramp-0003", 3], null, 'var c=thisComp.layer("' + ctrlName + '");fromCompToSurface(toComp([0, c.effect("Height")("Slider")/2]));');
            setP(ramp, ["ADBE Ramp-0004", 4], tint.concat([1]));
            setP(ramp, ["ADBE Ramp-0007", 7], 55); // blend with original
        } catch (e2) { }

        // 5. rim light (top-left highlight that fades out)
        var rim = roundedRect(comp, { name: tag + " Rim", w: w, h: h, r: r, stroke: [1, 1, 1], strokeWidth: 2, strokeOpacity: 100, ctrl: ctrlName });
        rim.property("ADBE Transform Group").property("ADBE Opacity").setValue(rimOp);
        rim.property("ADBE Transform Group").property("ADBE Opacity").expression = C + 'c.effect("Rim Light")("Slider");';
        var lw = fx(rim, "ADBE Linear Wipe", "Rim Fade");
        setP(lw, ["ADBE Linear Wipe-0001", 1], 35);
        setP(lw, ["ADBE Linear Wipe-0002", 2], 315);
        setP(lw, ["ADBE Linear Wipe-0003", 3], Math.max(w, h) * 0.9);
        var rimBlend = rim.duplicate();
        rimBlend.name = tag + " Rim Glow";
        var rg = fx(rimBlend, "ADBE Gaussian Blur 2", "Glow");
        setP(rg, ["ADBE Gaussian Blur 2-0001", 1], 6);
        rimBlend.blendingMode = BlendingMode.ADD;

        // 6. controller null (top)
        var ctrl = comp.layers.addNull();
        ctrl.name = ctrlName;
        ctrl.label = 11;
        slider(ctrl, "Width", w);
        slider(ctrl, "Height", h);
        slider(ctrl, "Corner Radius", r);
        slider(ctrl, "Blur", blur);
        slider(ctrl, "Refraction", refr);
        colorCtrl(ctrl, "Tint Color", tint);
        slider(ctrl, "Tint Opacity", tintOp);
        slider(ctrl, "Rim Light", rimOp);
        slider(ctrl, "Shadow", shadowOp);
        ctrl.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50]);
        ctrl.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);

        var kids = [shadow, matte, body, rim, rimBlend];
        for (var i = 0; i < kids.length; i++) {
            kids[i].property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
            kids[i].parent = ctrl;
            kids[i].shy = !!o.shy;
            kids[i].label = 11;
        }
        adj.label = 11;
        adj.shy = !!o.shy;
        if (o.shy) comp.hideShyLayers = true;
        var all = [ctrl, rimBlend, rim, body, matte, adj, shadow];
        for (var a = 0; a < all.length; a++) startOfComp(all[a], comp);
        // real glass edges: inner glow, bevel, inner shadow, hairline stroke (layer styles)
        try {
            glassSurface(comp, body, { edge: Math.max(4, Math.min(w, h) / 22), shadow: 0, rim: 30, innerGlow: 55, highlight: 80 });
            var fo = findProp(body.property("ADBE Layer Styles"), ["ADBE Layer Fill Opacity2", "Fill Opacity"], true);
            if (fo) { fo.setValue(tintOp); fo.expression = C + 'c.effect("Tint Opacity")("Slider");'; }
            else {
                var bf = body.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Graphic - Fill");
                bf.property("ADBE Vector Fill Opacity").expression = C + 'c.effect("Tint Opacity")("Slider");';
            }
        } catch (eS) { }
        selectOnly(comp, ctrl);
        lastGlass = { ctrl: ctrl, adj: adj, name: ctrlName };
        return label + " created. Move & tweak it with \"" + ctrlName + "\".";
    }

    T.liquidGlass = function (o) { return buildGlass(o, "Liquid Glass"); };
    T.frostedGlass = function (o) { return buildGlass(o, "Frosted Glass"); };
    T.glassPill = function (o) {
        o.radius = num(o.height, 120) / 2;
        return buildGlass(o, "Glass Pill");
    };

    T.glassCircle = function (o) {
        o.height = num(o.width, 360);
        o.radius = o.height / 2;
        return buildGlass(o, "Glass Orb");
    };

    T.gradientBg = function (o) {
        var comp = activeComp();
        var l = addSolid(comp, uniqueName(comp, "Exlo Gradient"), [0, 0, 0], false);
        var g = fx(l, "ADBE Ramp", "Gradient");
        var a = num(o.angle, 135) * Math.PI / 180, cx = comp.width / 2, cy = comp.height / 2, d = Math.sqrt(cx * cx + cy * cy);
        setP(g, ["ADBE Ramp-0001", 1], [cx - Math.cos(a) * d, cy - Math.sin(a) * d]);
        setP(g, ["ADBE Ramp-0002", 2], hex(o.colorA, [1, 0.4, 0.9]).concat([1]));
        setP(g, ["ADBE Ramp-0003", 3], [cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
        setP(g, ["ADBE Ramp-0004", 4], hex(o.colorB, [0.3, 0.1, 0.6]).concat([1]));
        setP(g, ["ADBE Ramp-0006", 6], 10);
        if (bool(o.animate, true)) {
            var base = 'var a=' + (num(o.angle, 135) * Math.PI / 180) + '+time*' + (num(o.speed, 20) * Math.PI / 180) + ';' +
                'var c=[thisComp.width/2, thisComp.height/2]; var d=length(c);';
            setP(g, ["ADBE Ramp-0001", 1], null, base + 'c-[Math.cos(a),Math.sin(a)]*d;');
            setP(g, ["ADBE Ramp-0003", 3], null, base + 'c+[Math.cos(a),Math.sin(a)]*d;');
        }
        l.moveToEnd();
        l.locked = bool(o.lock, false);
        return "Gradient background added.";
    };

    T.vignette = function (o) {
        var comp = activeComp();
        var vc = hex(o.color, [0, 0, 0]), dark = vc[0] + vc[1] + vc[2] < 0.05;
        var l = addSolid(comp, uniqueName(comp, "Exlo Vignette"), vc, false);
        var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        m.property("ADBE Mask Shape").setValue(ellipseShape(comp.width / 2, comp.height / 2, comp.width * 0.55, comp.height * 0.6));
        m.inverted = true;
        var f = num(o.softness, 40) / 100 * comp.width;
        m.property("ADBE Mask Feather").setValue([f, f]);
        l.property("ADBE Transform Group").property("ADBE Opacity").setValue(num(o.strength, 60));
        l.blendingMode = dark ? BlendingMode.MULTIPLY : BlendingMode.NORMAL;
        return "Vignette added.";
    };

    T.filmGrain = function (o) {
        var comp = activeComp();
        var l = addSolid(comp, uniqueName(comp, "Exlo Grain"), [0.5, 0.5, 0.5], false);
        var n = fx(l, "ADBE Fractal Noise", "Grain");
        setP(n, ["ADBE Fractal Noise-0001", "Fractal Type", 1], 1);
        setP(n, ["Contrast"], 140);
        var sz = num(o.size, 0.6);
        try { var tf = findProp(n, ["Transform"]); setIn(tf, ["Scale"], Math.max(3, 8 * sz / 0.6)); } catch (e0) { }
        setP(n, ["Evolution"], null, 'posterizeTime(24); time*2000;');
        if (bool(o.color, false)) { var t2 = fx(l, "ADBE Noise", "Colour grain"); setP(t2, ["ADBE Noise-0001", 1], 6); setP(t2, ["ADBE Noise-0002", 2], 1); }
        l.blendingMode = BlendingMode.OVERLAY;
        tr(l, "ADBE Opacity").setValue(Math.min(100, num(o.amount, 8) * 6));
        return "Film grain added (animated, 24 fps, Overlay).";
    };

    T.cameraShake = function (o) {
        var comp = activeComp();
        var l = addSolid(comp, uniqueName(comp, "Exlo Shake"), [1, 1, 1], true);
        slider(l, "Frequency", num(o.frequency, 3));
        slider(l, "Amplitude", num(o.amplitude, 25));
        slider(l, "Rotation", num(o.rotation, 1.5));
        slider(l, "Seed", Math.floor(Math.random() * 999));
        var t = fx(l, "ADBE Geometry2", "Shake");
        var seed = 'seedRandom(effect("Seed")("Slider"),true);';
        setP(t, ["Position", "ADBE Geometry2-0002", 2], null, seed + 'wiggle(effect("Frequency")("Slider"), effect("Amplitude")("Slider"));');
        setP(t, ["Scale Height", "Scale", 4], 100 + num(o.amplitude, 25) / 4);
        setP(t, ["Rotation", "ADBE Geometry2-0007", 8], null, seed + 'wiggle(effect("Frequency")("Slider"), effect("Rotation")("Slider"));');
        setP(t, ["Use Composition\u2019s Shutter Angle", "Use Composition's Shutter Angle", "ADBE Geometry2-0009", 10], 0);
        setP(t, ["Shutter Angle", "ADBE Geometry2-0010", 11], 180);
        return "Camera shake added. Adjust sliders on the layer.";
    };

    function jsStr(t) {
        return '"' + String(t).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n|\r/g, "\\r") + '"';
    }

    T.typewriter = function (o) {
        var comp = activeComp();
        var txt = o.text || "Made with Exlo Tools";
        var speed = num(o.speed, 15);
        var l = comp.layers.addText(txt);
        l.name = uniqueName(comp, "Exlo Typewriter");
        var td = l.property("ADBE Text Properties").property("ADBE Text Document");
        var doc = td.value;
        doc.fontSize = num(o.size, 80);
        doc.applyFill = true;
        doc.fillColor = hex(o.color, [1, 1, 1]);
        doc.justification = ParagraphJustification.LEFT_JUSTIFY;
        td.setValue(doc);
        // anchor on the centre of the full sentence, so typing never shifts it
        var r = l.sourceRectAtTime(comp.time, false);
        l.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
        l.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        var t0 = comp.time;
        if (bool(o.cursor, true)) {
            td.expression = '// Exlo Typewriter\nvar s=' + jsStr(txt) + ', t0=' + t0 + ', cps=' + speed + ';\n' +
                'var n=Math.max(0, Math.min(s.length, Math.floor((time-t0)*cps)));\n' +
                'var cur=(n<s.length || Math.floor(time*2)%2==0) ? "|" : " ";\n' +
                '(time<t0) ? "" : s.substr(0,n)+cur;';
        } else {
            var an = l.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
            an.name = "Typewriter";
            an.property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
            var sel = l.property("ADBE Text Properties").property("ADBE Text Animators").property(1)
                .property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            var start = sel.property("ADBE Text Percent Start");
            start.setValueAtTime(t0, 0);
            start.setValueAtTime(t0 + txt.length / speed, 100);
            try { sel.property("ADBE Text Range Advanced").property("ADBE Text Selector Smoothness").setValue(0); } catch (e) { }
        }
        return "Typewriter text created.";
    };

    T.adjustmentLayer = function () {
        var comp = activeComp();
        addSolid(comp, uniqueName(comp, "Adjustment"), [1, 1, 1], true);
        return "Adjustment layer added.";
    };

    /* ---------------------------------------------------------- EFFECTS (selected layers) */

    T.neonGlow = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var c = hex(o.color, [1, 0.42, 0.96]);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i];
            var tint = fx(l, "ADBE Fill", "Neon Color");
            setP(tint, ["ADBE Fill-0002", 3], c);
            var radii = [num(o.radius, 30) * 0.25, num(o.radius, 30), num(o.radius, 30) * 3];
            for (var g = 0; g < radii.length; g++) {
                var gl = fx(l, "ADBE Glo2", "Neon Glow " + (g + 1));
                setP(gl, ["ADBE Glo2-0002", 2], 40);
                setP(gl, ["ADBE Glo2-0003", 3], radii[g]);
                setP(gl, ["ADBE Glo2-0004", 4], num(o.intensity, 1.2));
            }
        }
        return "Neon glow applied to " + ls.length + " layer(s).";
    };

    T.softShadow = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        for (var i = 0; i < ls.length; i++) {
            var d = fx(ls[i], "ADBE Drop Shadow", "Soft Shadow");
            setP(d, ["ADBE Drop Shadow-0001", "Shadow Color", 1], hex(o.color, [0, 0, 0]).concat([1]));
            setP(d, ["ADBE Drop Shadow-0002", 2], num(o.opacity, 40) * 2.55);
            setP(d, ["ADBE Drop Shadow-0003", 3], 180);
            setP(d, ["ADBE Drop Shadow-0004", 4], num(o.distance, 20));
            setP(d, ["ADBE Drop Shadow-0005", 5], num(o.softness, 60));
        }
        return "Soft shadow applied to " + ls.length + " layer(s).";
    };

    T.chromatic = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var amt = num(o.amount, 6);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i];
            var ctrl = slider(l, "RGB Split", amt);
            // red + blue duplicates screened over the original
            var cols = [[1, 0, 0], [0, 0, 1]], dirs = [-1, 1];
            for (var c = 0; c < 2; c++) {
                var d = l.duplicate();
                d.name = l.name + (c === 0 ? " [R]" : " [B]");
                var fxs = d.property("ADBE Effect Parade");
                // remove copied split slider to avoid duplicates
                for (var k = fxs.numProperties; k >= 1; k--) { if (fxs.property(k).name === "RGB Split") fxs.property(k).remove(); }
                var tint = fx(d, "ADBE Fill", "Channel Color");
                setP(tint, ["ADBE Fill-0002", 3], cols[c]);
                d.blendingMode = BlendingMode.SCREEN;
                var tr = fx(d, "ADBE Geometry2", "Offset");
                setP(tr, ["ADBE Geometry2-0002", 2], null,
                    'var a=thisComp.layer("' + l.name + '").effect("RGB Split")("Slider")*' + dirs[c] + ';value+[a,0];');
                d.moveBefore(l);
                d.parent = l;
            }
        }
        return "Chromatic aberration added. Control it with the 'RGB Split' slider.";
    };

    T.motionBlurAll = function () {
        var comp = activeComp(), on = false;
        for (var i = 1; i <= comp.numLayers; i++) { if (!comp.layer(i).motionBlur) { on = true; break; } }
        for (var j = 1; j <= comp.numLayers; j++) { try { comp.layer(j).motionBlur = on; } catch (e) { } }
        comp.motionBlur = true;
        return "Motion blur " + (on ? "ON" : "OFF") + " for all layers.";
    };

    /* ---------------------------------------------------------- ANIMATE */

    function animateLayers(o, builder, label) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var dur = num(o.duration, 0.6), stag = num(o.stagger, 0) * comp.frameDuration;
        for (var i = 0; i < ls.length; i++) builder(ls[i], comp.time + stag * i, dur, comp);
        return label + " applied to " + ls.length + " layer(s).";
    }

    T.popIn = function (o) {
        return animateLayers(o, function (l, t, d) {
            var s = l.property("ADBE Transform Group").property("ADBE Scale"), v = s.value, zero = [], over = [];
            for (var i = 0; i < v.length; i++) { zero.push(0); over.push(v[i] * (1 + num(o.overshoot, 12) / 100)); }
            s.setValueAtTime(t, zero);
            s.setValueAtTime(t + d * 0.6, over);
            s.setValueAtTime(t + d, v);
            easeKeys(s, 70, 70);
            var op = l.property("ADBE Transform Group").property("ADBE Opacity"), ov = op.value;
            op.setValueAtTime(t, 0); op.setValueAtTime(t + d * 0.3, ov);
            easeKeys(op, 50, 50);
        }, "Pop in");
    };

    T.fadeIn = function (o) {
        return animateLayers(o, function (l, t, d) {
            var op = l.property("ADBE Transform Group").property("ADBE Opacity"), ov = op.value;
            op.setValueAtTime(t, 0); op.setValueAtTime(t + d, ov);
            easeKeys(op, 75, 75);
        }, "Fade in");
    };

    T.slideUp = function (o) {
        return animateLayers(o, function (l, t, d, comp) {
            var p = l.property("ADBE Transform Group").property("ADBE Position");
            if (p.dimensionsSeparated) throw new Error("Unseparate position dimensions on \"" + l.name + "\".");
            var v = p.value, from = v.slice(0);
            var dir = o.direction || "up", dist = num(o.distance, 150);
            if (dir === "up") from[1] += dist; else if (dir === "down") from[1] -= dist; else if (dir === "left") from[0] += dist; else from[0] -= dist;
            p.setValueAtTime(t, from); p.setValueAtTime(t + d, v);
            for (var k = 1; k <= p.numKeys; k++) easeKey(p, k, 90, 90, 1);
            var op = l.property("ADBE Transform Group").property("ADBE Opacity"), ov = op.value;
            op.setValueAtTime(t, 0); op.setValueAtTime(t + d * 0.6, ov);
            easeKeys(op, 60, 60);
            if (bool(o.blur, true)) { l.motionBlur = true; comp.motionBlur = true; }
        }, "Slide in");
    };

    T.blurIn = function (o) {
        return animateLayers(o, function (l, t, d) {
            var b = fx(l, "ADBE Gaussian Blur 2", "Blur In");
            var p = b.property(1);
            p.setValueAtTime(t, num(o.amount, 60)); p.setValueAtTime(t + d, 0);
            easeKeys(p, 80, 80);
            var op = l.property("ADBE Transform Group").property("ADBE Opacity"), ov = op.value;
            op.setValueAtTime(t, 0); op.setValueAtTime(t + d * 0.5, ov);
            easeKeys(op, 60, 60);
        }, "Blur in");
    };

    T.popOut = function (o) {
        return animateLayers(o, function (l, t, d) {
            var s = l.property("ADBE Transform Group").property("ADBE Scale"), v = s.valueAtTime(t, false), zero = [], over = [];
            for (var i = 0; i < v.length; i++) { zero.push(0); over.push(v[i] * 1.1); }
            s.setValueAtTime(t, v); s.setValueAtTime(t + d * 0.35, over); s.setValueAtTime(t + d, zero);
            easeKeys(s, 70, 70);
            var op = l.property("ADBE Transform Group").property("ADBE Opacity"), ov = op.valueAtTime(t, false);
            op.setValueAtTime(t + d * 0.6, ov); op.setValueAtTime(t + d, 0);
        }, "Pop out");
    };

    T.easeKeys = function (o) {
        var presets = { ease: [33, 33], smooth: [75, 75], snappy: [90, 15], expo: [95, 95], linear: [0, 0] };
        var p = presets[o.style] || [num(o.inInf, 75), num(o.outInf, 75)];
        var count = 0;
        eachSelectedProperty(activeComp(), function (prop) {
            var keys = prop.selectedKeys;
            if (!keys || !keys.length) return false;
            for (var i = 0; i < keys.length; i++) {
                if (o.style === "linear") prop.setInterpolationTypeAtKey(keys[i], KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
                else easeKey(prop, keys[i], p[0], p[1]);
                count++;
            }
        });
        return "Eased " + count + " keyframe(s).";
    };

    /* ---------------------------------------------------------- EXPRESSIONS */

    var EXPR = {
        bounce: function (o) {
            return '// Exlo Bounce\nvar amp=' + num(o.amp, 0.06) + ', freq=' + num(o.freq, 3) + ', decay=' + num(o.decay, 6) + ';\n' +
                'var n=0; if(numKeys>0){n=nearestKey(time).index; if(key(n).time>time) n--;}\n' +
                'var t=(n==0)?0:time-key(n).time;\n' +
                'if(n>0 && t<1){var v=velocityAtTime(key(n).time-thisComp.frameDuration/10); value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);} else {value;}';
        },
        loop: function (o) { return 'loopOut("' + (o.type || "cycle") + '");'; },
        wiggle: function (o) { return '// Exlo Wiggle\nwiggle(' + num(o.freq, 2) + ', ' + num(o.amp, 30) + ');'; },
        hover: function (o) {
            return '// Exlo Float\nvar P=' + num(o.speed, 3) + ', A=' + num(o.amount, 15) + ';\n' +
                'var y=Math.sin(time*2*Math.PI/P)*A; var x=Math.sin(time*Math.PI/P+1.3)*A*0.35;\n' +
                '(value instanceof Array) ? value+[x,y].concat(value.length>2?[0]:[]) : value+y;';
        },
        spin: function (o) { return '// Exlo Spin\nvalue + time*' + num(o.speed, 90) + ';'; },
        pulse: function (o) {
            return '// Exlo Pulse\nvar s=1+Math.sin(time*' + num(o.speed, 4) + ')*' + (num(o.amount, 5) / 100) + ';\nvalue*s;';
        }
    };

    T.expression = function (o) {
        var f = EXPR[o.kind]; if (!f) throw new Error("Unknown expression.");
        var code = f(o), n = eachSelectedProperty(activeComp(), function (p) {
            if (!p.canSetExpression) return false;
            p.expression = code;
        });
        return "Expression added to " + n + " property(ies).";
    };

    T.clearExpressions = function () {
        var n = eachSelectedProperty(activeComp(), function (p) { if (!p.canSetExpression) return false; p.expression = ""; });
        return "Cleared " + n + " expression(s).";
    };

    /* ---------------------------------------------------------- UTILITY */

    T.centerAnchor = function () {
        var comp = activeComp(), ls = selectedLayers(comp, true), n = 0;
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i];
            try {
                var r = l.sourceRectAtTime(comp.time, false);
                var ap = l.property("ADBE Transform Group").property("ADBE Anchor Point");
                var pos = l.property("ADBE Transform Group").property("ADBE Position");
                var old = ap.value, nw = [r.left + r.width / 2, r.top + r.height / 2];
                if (old.length > 2) nw.push(old[2]);
                var s = l.property("ADBE Transform Group").property("ADBE Scale").value;
                var dx = (nw[0] - old[0]) * s[0] / 100, dy = (nw[1] - old[1]) * s[1] / 100;
                if (ap.numKeys === 0) ap.setValue(nw);
                if (pos.numKeys === 0 && !pos.dimensionsSeparated) {
                    var pv = pos.value; pv[0] += dx; pv[1] += dy; pos.setValue(pv);
                }
                n++;
            } catch (e) { }
        }
        return "Centered anchor on " + n + " layer(s).";
    };

    T.parentNull = function () {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var x = 0, y = 0;
        for (var i = 0; i < ls.length; i++) { var p = ls[i].property("ADBE Transform Group").property("ADBE Position").value; x += p[0]; y += p[1]; }
        var nl = comp.layers.addNull();
        nl.name = uniqueName(comp, "Exlo Controller");
        nl.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([50, 50]);
        nl.property("ADBE Transform Group").property("ADBE Position").setValue([x / ls.length, y / ls.length]);
        nl.label = 11;
        for (var j = 0; j < ls.length; j++) { if (!ls[j].parent) ls[j].parent = nl; }
        startOfComp(nl, comp);
        return "Controller null created for " + ls.length + " layer(s).";
    };

    T.stagger = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        if (ls.length < 2) throw new Error("Select 2 or more layers.");
        var f = num(o.frames, 3) * comp.frameDuration;
        var arr = []; for (var i = 0; i < ls.length; i++) arr.push(ls[i]);
        arr.sort(function (a, b) { return a.index - b.index; });
        if (bool(o.reverse, false)) arr.reverse();
        var base = arr[0].inPoint;
        for (var j = 0; j < arr.length; j++) { arr[j].startTime += (base + f * j) - arr[j].inPoint; }
        return "Staggered " + arr.length + " layers by " + num(o.frames, 3) + " frames.";
    };

    T.fitToComp = function () {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i], r = l.sourceRectAtTime(comp.time, false);
            if (!r.width || !r.height) continue;
            var s = Math.max(comp.width / r.width, comp.height / r.height) * 100;
            var sc = l.property("ADBE Transform Group").property("ADBE Scale"), v = sc.value;
            v[0] = s; v[1] = s; sc.setValue(v);
            l.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2].concat(l.threeDLayer ? [0] : []));
            l.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2].concat(l.threeDLayer ? [0] : []));
        }
        return "Fitted " + ls.length + " layer(s) to the comp.";
    };

    T.trimComp = function () {
        var comp = activeComp();
        var s = comp.workAreaStart, d = comp.workAreaDuration;
        for (var i = 1; i <= comp.numLayers; i++) { var l = comp.layer(i); var lk = l.locked; l.locked = false; l.startTime -= s; l.locked = lk; }
        comp.duration = d;
        comp.workAreaStart = 0;
        return "Comp trimmed to the work area (" + d.toFixed(2) + "s).";
    };

    T.renameLayers = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var base = o.name || "Layer";
        var arr = []; for (var i = 0; i < ls.length; i++) arr.push(ls[i]);
        arr.sort(function (a, b) { return a.index - b.index; });
        for (var j = 0; j < arr.length; j++) arr[j].name = base + " " + (j + 1);
        return "Renamed " + arr.length + " layer(s).";
    };

    T.deleteHidden = function () {
        var comp = activeComp(), n = 0;
        for (var i = comp.numLayers; i >= 1; i--) {
            var l = comp.layer(i);
            if (!l.enabled && !l.isTrackMatte && !l.hasTrackMatte && !l.locked) {
                // keep layers used as mattes in the 2023+ matte system
                var used = false;
                for (var j = 1; j <= comp.numLayers; j++) { try { if (comp.layer(j).trackMatteLayer === l) { used = true; break; } } catch (e) { } }
                if (!used && !(l.hasAudio && l.audioEnabled)) { l.remove(); n++; }
            }
        }
        return "Removed " + n + " hidden layer(s).";
    };

    /* ==========================================================
       V2 — LAYER STYLES, GLASSIFY, TEXT, MOTION, TRANSITIONS, GLOW, PLUGINS
       ========================================================== */

    // Find a child property by matchName or display name (case-insensitive), recursively optional
    function findProp(group, names, deep) {
        if (!group) return null;
        for (var n = 0; n < names.length; n++) {
            var k = String(names[n]).toLowerCase();
            for (var i = 1; i <= group.numProperties; i++) {
                var p = group.property(i);
                if (p.matchName.toLowerCase() === k || p.name.toLowerCase() === k) return p;
            }
        }
        if (deep) {
            for (var j = 1; j <= group.numProperties; j++) {
                var g = group.property(j);
                if (g.propertyType !== PropertyType.PROPERTY) { var r = findProp(g, names, true); if (r) return r; }
            }
        }
        return null;
    }
    // findProp, falling back to a parameter index; throws a readable error instead of a null crash
    function need(group, names, idx, label) {
        var p = null;
        try { p = findProp(group, names, false); } catch (e) { }
        if (!p && idx) { try { p = group.property(idx); } catch (e2) { } }
        if (!p) throw new Error("Couldn't find \"" + (label || names[0]) + "\" in this AE version.");
        return p;
    }
    function setIn(group, names, value) {
        try { var p = findProp(group, names, false); if (p) { p.setValue(value); return p; } } catch (e) { }
        return null;
    }

    /* ---------- layer styles (Photoshop-style, run through AE menu commands) ---------- */
    var STYLE = {
        dropShadow: { cmd: "Drop Shadow", id: 9000 },
        innerShadow: { cmd: "Inner Shadow", id: 9001 },
        outerGlow: { cmd: "Outer Glow", id: 9002 },
        innerGlow: { cmd: "Inner Glow", id: 9003 },
        bevelEmboss: { cmd: "Bevel and Emboss", id: 9004 },
        frameFX: { cmd: "Stroke", id: 9008 }
    };
    function styleGroup(layer, key) {
        var ls = layer.property("ADBE Layer Styles");
        if (!ls) return null;
        for (var i = 1; i <= ls.numProperties; i++) {
            var p = ls.property(i);
            if (p.matchName.indexOf(key + "/") === 0) return p;
        }
        return null;
    }
    function styleOn(layer, key) {
        var g = styleGroup(layer, key);
        try { return !!(g && g.enabled && layer.property("ADBE Layer Styles").enabled); } catch (e) { return false; }
    }
    function selectOnly(comp, layer) {
        for (var i = 1; i <= comp.numLayers; i++) comp.layer(i).selected = false;
        layer.selected = true;
    }
    // Add a layer style and set its params: params = { "opacity": 50, "blur": 10, ... } (suffix after "key/")
    function addStyle(comp, layer, key, params) {
        if (!styleOn(layer, key)) {
            selectOnly(comp, layer);
            var id = 0;
            try { id = app.findMenuCommandId(STYLE[key].cmd); } catch (e) { }
            if (id) { try { app.executeCommand(id); } catch (e2) { } }
            if (!styleOn(layer, key)) { try { app.executeCommand(STYLE[key].id); } catch (e3) { } }
            if (!styleOn(layer, key)) return false;
        }
        var g = styleGroup(layer, key);
        for (var p in params) {
            if (!params.hasOwnProperty(p)) continue;
            try {
                var prop = findProp(g, [key + "/" + p], false);
                if (prop) prop.setValue(params[p]);
            } catch (e4) { }
        }
        return true;
    }
    function setFillOpacity(layer, pct) {
        try {
            var p = findProp(layer.property("ADBE Layer Styles"), ["ADBE Layer Fill Opacity2", "Fill Opacity"], true);
            if (p) { p.setValue(pct); return true; }
        } catch (e) { }
        return false;
    }
    function restoreSelection(comp, list) {
        for (var i = 1; i <= comp.numLayers; i++) comp.layer(i).selected = false;
        for (var j = 0; j < list.length; j++) { try { list[j].selected = true; } catch (e) { } }
    }
    function copyList(a) { var r = []; for (var i = 0; i < a.length; i++) r.push(a[i]); return r; }

    // Glass surface look on any layer (used by glass rigs and Glassify)
    function glassSurface(comp, layer, o) {
        var size = num(o.edge, 14), white = hex(o.lightColor, [1, 1, 1]).concat([1]), shade = hex(o.shadowColor, [0, 0, 0]).concat([1]);
        addStyle(comp, layer, "innerGlow", { color: white, opacity: num(o.innerGlow, 65), blur: size * 1.6, chokeMatte: 0 });
        addStyle(comp, layer, "bevelEmboss", {
            bevelStyle: 2, bevelTechnique: 1, strengthRatio: 160, bevelDirection: 1, blur: size, softness: size * 0.6,
            useGlobalAngle: 0, localLightingAngle: 120, localLightingAltitude: 35,
            highlightColor: white, highlightOpacity: num(o.highlight, 85), shadowColor: [0, 0, 0, 1], shadowOpacity: 18
        });
        addStyle(comp, layer, "innerShadow", { color: [0, 0, 0, 1], opacity: 18, useGlobalAngle: 0, localLightingAngle: -90, distance: size * 0.5, blur: size * 1.5 });
        addStyle(comp, layer, "frameFX", { size: Math.max(1, size / 8), color: white, opacity: num(o.rim, 45), style: 2 });
        if (num(o.shadow, 25) > 0)
            addStyle(comp, layer, "dropShadow", { color: shade, opacity: num(o.shadow, 25), useGlobalAngle: 0, localLightingAngle: 90, distance: size * 1.2, blur: size * 4 });
    }

    function textLayersOf(comp) {
        var ls = selectedLayers(comp, true), out = [];
        for (var i = 0; i < ls.length; i++) if (ls[i] instanceof TextLayer) out.push(ls[i]);
        if (!out.length) throw new Error("Select one or more TEXT layers.");
        return out;
    }

    /* ---------- GLASSIFY: turn any selected layer (text, shape, logo) into liquid glass ---------- */
    function glassifyLayer(comp, L, o) {
        var ref = 'thisComp.layer("' + L.name.replace(/"/g, '\\"') + '")';
        // 1) hidden matte copy that follows the original
        var matte = L.duplicate();
        matte.name = L.name + " · glass matte";
        try { var st = matte.property("ADBE Layer Styles"); if (st) st.enabled = false; } catch (e0) { }
        var tr = matte.property("ADBE Transform Group");
        var links = [["ADBE Anchor Point", "anchorPoint"], ["ADBE Position", "position"], ["ADBE Scale", "scale"], ["ADBE Rotate Z", "rotation"]];
        if (matte.threeDLayer) links = links.concat([["ADBE Orientation", "orientation"], ["ADBE Rotate X", "xRotation"], ["ADBE Rotate Y", "yRotation"]]);
        for (var i = 0; i < links.length; i++) {
            try { var p = tr.property(links[i][0]); if (p.dimensionsSeparated) p.dimensionsSeparated = false; p.expression = ref + ".transform." + links[i][1] + ";"; } catch (e1) { }
        }
        try { tr.property("ADBE Opacity").expression = "100;"; } catch (e2) { }
        if (L instanceof TextLayer) {
            try { matte.property("ADBE Text Properties").property("ADBE Text Document").expression = ref + ".text.sourceText;"; } catch (e3) { }
        }
        matte.enabled = false;

        // 2) refraction adjustment layer under the original
        var adj = addSolid(comp, L.name + " · glass refraction", [1, 1, 1], true);
        adj.moveAfter(L);
        adj.inPoint = L.inPoint; adj.outPoint = L.outPoint;
        slider(adj, "Blur", num(o.blur, 14));
        slider(adj, "Refraction", num(o.refraction, 40));
        var oc = fx(adj, "ADBE Optics Compensation", "Refraction");
        setP(oc, ["ADBE Optics Compensation-0001", "Field Of View (FOV)", 1], num(o.refraction, 40), 'effect("Refraction")("Slider");');
        setP(oc, ["ADBE Optics Compensation-0004", "View Center", 4], null, ref + '.toComp(' + ref + '.anchorPoint);');
        setP(oc, ["ADBE Optics Compensation-0005", "Optimal Pixels (Warning: Reverse Distortion Not Optimal)", 5], 1);
        var gb = fx(adj, "ADBE Gaussian Blur 2", "Frost");
        setP(gb, ["ADBE Gaussian Blur 2-0001", "Blurriness", 1], num(o.blur, 14), 'effect("Blur")("Slider");');
        setP(gb, ["ADBE Gaussian Blur 2-0003", "Repeat Edge Pixels", 3], 1);
        try { var vb = fx(adj, "ADBE Vibrance", "Vibrance"); setP(vb, ["ADBE Vibrance-0001", "Vibrance", 1], 30); } catch (e4) { }
        var bc = fx(adj, "ADBE Brightness & Contrast 2", "Light");
        setP(bc, ["ADBE Brightness & Contrast 2-0001", "Brightness", 1], 10);
        if (typeof adj.setTrackMatte === "function") { adj.setTrackMatte(matte, TrackMatteType.ALPHA); matte.moveAfter(adj); }
        else { matte.moveBefore(adj); adj.trackMatteType = TrackMatteType.ALPHA; }
        adj.label = 11; matte.label = 11;

        // 3) the original becomes the glass surface: white body, mostly transparent, lit edges
        var f = fx(L, "ADBE Fill", "Glass Body");
        setP(f, ["Color", "ADBE Fill-0002", 3], hex(o.tint, [1, 1, 1]));
        glassSurface(comp, L, o);
        setFillOpacity(L, num(o.tintOpacity, 12));
        return true;
    }

    T.glassify = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true));
        for (var i = 0; i < ls.length; i++) glassifyLayer(comp, ls[i], o);
        restoreSelection(comp, ls);
        return "Glass applied to " + ls.length + " layer(s). Sliders live on the \"glass refraction\" layer.";
    };

    T.glassText = function (o) {
        var comp = activeComp();
        var l = comp.layers.addText(o.text || "Liquid Glass");
        l.name = uniqueName(comp, "Glass Text");
        var td = l.property("ADBE Text Properties").property("ADBE Text Document"), doc = td.value;
        doc.fontSize = num(o.size, 220);
        try { if (o.font) doc.font = o.font; } catch (e) { }
        doc.applyFill = true; doc.fillColor = [1, 1, 1];
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        try { doc.fauxBold = bool(o.bold, true); } catch (e2) { }
        td.setValue(doc);
        var r = l.sourceRectAtTime(comp.time, false);
        l.property("ADBE Transform Group").property("ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
        l.property("ADBE Transform Group").property("ADBE Position").setValue([comp.width / 2, comp.height / 2]);
        startOfComp(l, comp);
        o.edge = num(o.edge, Math.max(4, doc.fontSize / 16));
        glassifyLayer(comp, l, o);
        selectOnly(comp, l);
        return "Glass text created. Edit the text and the glass follows.";
    };

    /* ---------- TEXT ANIMATION ENGINE (expression selectors = buttery, editable) ---------- */
    var EASES = {
        expo: { o: 't>=1?1:1-Math.pow(2,-10*t)', i: 't<=0?0:Math.pow(2,10*t-10)' },
        quint: { o: '1-Math.pow(1-t,5)', i: 'Math.pow(t,5)' },
        smooth: { o: '1-Math.pow(1-t,3)', i: 't*t*t' },
        back: { o: '1+2.70158*Math.pow(t-1,3)+1.70158*Math.pow(t-1,2)', i: '2.70158*t*t*t-1.70158*t*t' },
        elastic: { o: 't<=0?0:(t>=1?1:Math.pow(2,-10*t)*Math.sin((t*10-0.75)*2.0944)+1)', i: 't<=0?0:(t>=1?1:-Math.pow(2,10*t-10)*Math.sin((t*10-10.75)*2.0944))' },
        bounce: { o: 'bo(t)', i: '1-bo(1-t)', fn: 'function bo(x){var n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d){x-=1.5/d;return n*x*x+0.75;}if(x<2.5/d){x-=2.25/d;return n*x*x+0.9375;}x-=2.625/d;return n*x*x+0.984375;}\n' },
        linear: { o: 't', i: 't' }
    };

    // presets: props = [[matchName, value(em-relative fn or value)]], based: 1 chars, 3 words, 4 lines
    var TEXT_PRESETS = {
        appleFadeUp: { label: "Fade Up", based: 3, ease: "expo", dur: 1.0, stag: 0.08, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [0, em * 0.45, 0]], ["ADBE Text Blur", [0, em * 0.06]]]; } },
        appleBlurIn: { label: "Blur In", based: 1, ease: "quint", dur: 0.9, stag: 0.03, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Blur", [em * 0.15, em * 0.15]], ["ADBE Text Scale 3D", [125, 125, 100]]]; } },
        appleRise: { label: "Rise", based: 4, ease: "expo", dur: 1.2, stag: 0.12, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [0, em * 0.9, 0]]]; } },
        appleZoom: { label: "Keynote Zoom", based: 3, ease: "expo", dur: 1.2, stag: 0.06, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Scale 3D", [160, 160, 100]], ["ADBE Text Blur", [em * 0.12, em * 0.12]]]; } },
        appleTracking: { label: "Tracking In", based: 4, ease: "expo", dur: 1.8, stag: 0.1, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Tracking Amount", 180], ["ADBE Text Blur", [em * 0.1, 0]]]; } },
        appleSlide: { label: "Soft Slide", based: 3, ease: "quint", dur: 0.9, stag: 0.07, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [-em * 0.5, 0, 0]], ["ADBE Text Blur", [em * 0.1, 0]]]; } },
        cascade: { label: "Cascade", based: 1, ease: "back", dur: 0.7, stag: 0.035, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [0, em * 0.6, 0]], ["ADBE Text Rotation", 18]]; } },
        scalePop: { label: "Scale Pop", based: 1, ease: "back", dur: 0.6, stag: 0.035, center: true, props: function () { return [["ADBE Text Opacity", 0], ["ADBE Text Scale 3D", [0, 0, 100]]]; } },
        dropIn: { label: "Drop In", based: 1, ease: "elastic", dur: 1.1, stag: 0.04, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [0, -em * 1.2, 0]]]; } },
        flip3D: { label: "3D Flip", based: 1, ease: "expo", dur: 1.0, stag: 0.04, threeD: true, center: true, props: function () { return [["ADBE Text Opacity", 0], ["ADBE Text Rotation X", -90]]; } },
        spinIn: { label: "Spin In", based: 1, ease: "back", dur: 0.8, stag: 0.03, center: true, props: function () { return [["ADBE Text Opacity", 0], ["ADBE Text Rotation", -180], ["ADBE Text Scale 3D", [0, 0, 100]]]; } },
        glowIn: { label: "Light Up", based: 1, ease: "smooth", dur: 0.8, stag: 0.04, props: function (em) { return [["ADBE Text Opacity", 0], ["ADBE Text Blur", [em * 0.3, em * 0.3]]]; } }
    };

    function OP() { return [["ADBE Text Opacity", 0]]; }
    var MORE_PRESETS = {
        maskReveal: { label: "Mask Reveal", based: 3, ease: "expo", dur: 0.9, stag: 0.07, mask: true,
            tracks: [{ props: function (em) { return [["ADBE Text Position 3D", [0, em * 1.15, 0]]]; } }] },
        letterLift: { label: "Letter Lift", based: 1, ease: "expo", dur: 0.8, stag: 0.028, mask: true,
            tracks: [{ props: function (em) { return [["ADBE Text Position 3D", [0, em * 1.1, 0]], ["ADBE Text Rotation", 14]]; } }] },
        focusPull: { label: "Focus Pull", based: 1, ease: "quint", dur: 1.1, stag: 0.025, center: true, tracks: [
            { props: OP, durMul: 0.45 },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.22, em * 0.22]]]; }, durMul: 1.25 },
            { props: function () { return [["ADBE Text Scale 3D", [135, 135, 100]]]; } }] },
        flyIn3D: { label: "3D Fly In", based: 1, ease: "expo", dur: 1.1, stag: 0.035, threeD: true, center: true, tracks: [
            { props: OP, durMul: 0.35 },
            { props: function (em) { return [["ADBE Text Position 3D", [0, 0, -em * 7]], ["ADBE Text Rotation Y", -35]]; } },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.12, em * 0.12]]]; }, durMul: 0.7 }] },
        distance3D: { label: "From the Distance", based: 3, ease: "quint", dur: 1.6, stag: 0.09, threeD: true, center: true, tracks: [
            { props: OP, durMul: 0.5 },
            { props: function (em) { return [["ADBE Text Position 3D", [0, 0, em * 14]]]; } },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.1, em * 0.1]]]; }, durMul: 0.8 }] },
        tumble3D: { label: "3D Tumble", based: 1, ease: "expo", dur: 1.2, stag: 0.03, threeD: true, center: true, tracks: [
            { props: OP, durMul: 0.4 },
            { props: function (em) { return [["ADBE Text Rotation X", 160], ["ADBE Text Position 3D", [0, 0, -em * 2.5]]]; }, random: 1 },
            { props: function () { return [["ADBE Text Rotation Y", 120], ["ADBE Text Rotation", 40]]; }, random: 2 }] },
        swing3D: { label: "3D Swing", based: 3, ease: "back", dur: 1.0, stag: 0.09, threeD: true, anchor: [-50, -50], tracks: [
            { props: OP, durMul: 0.35, ease: "smooth" },
            { props: function () { return [["ADBE Text Rotation Y", 100]]; } }] },
        helix3D: { label: "3D Helix", based: 1, ease: "expo", dur: 1.4, stag: 0.05, threeD: true, center: true, tracks: [
            { props: OP, durMul: 0.3 },
            { props: function (em) { return [["ADBE Text Rotation Y", -200], ["ADBE Text Position 3D", [0, -em * 0.35, em * 1.6]]]; } }] },
        bounce: { label: "Bounce Letters", based: 1, ease: "bounce", dur: 1.0, stag: 0.045, tracks: [
            { props: OP, durMul: 0.15, ease: "smooth" },
            { props: function (em) { return [["ADBE Text Position 3D", [0, -em * 1.4, 0]]]; } },
            { props: function () { return [["ADBE Text Scale 3D", [128, 76, 100]]]; }, amount: 'function bp(c,w){return Math.max(0,1-Math.abs(t-c)/w);}\nvar a=100*(bp(0.364,0.09)+0.5*bp(0.727,0.06)+0.25*bp(0.909,0.04));' },
            { props: function () { return [["ADBE Text Scale 3D", [88, 116, 100]]]; }, amount: 'var a=(t>0&&t<0.34)?100*Math.sin(t/0.34*Math.PI)*0.8:0;' }] },
        stretchIn: { label: "Stretch In", based: 1, ease: "expo", dur: 0.9, stag: 0.03, center: true, tracks: [
            { props: OP, durMul: 0.4 },
            { props: function () { return [["ADBE Text Scale 3D", [420, 60, 100]]]; } },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.2, 0]]]; }, durMul: 0.8 }] },
        cinematic: { label: "Cinematic Title", based: 4, ease: "quint", dur: 1.6, stag: 0.15, tracks: [
            { props: OP },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.12, em * 0.12]]]; }, durMul: 1.2 },
            { props: function () { return [["ADBE Text Tracking Amount", 90]]; }, grow: true, durMul: 4, ease: "linear" }] },
        quoteReveal: { label: "Quote Reveal", based: 4, ease: "expo", dur: 1.1, stag: 0.22, mask: true, tracks: [
            { props: function (em) { return [["ADBE Text Position 3D", [0, em * 1.25, 0]]]; } },
            { props: OP, durMul: 0.6, ease: "smooth" }] },
        docFade: { label: "Documentary Fade", based: 3, ease: "smooth", dur: 0.7, stag: 0.14, tracks: [
            { props: OP },
            { props: function (em) { return [["ADBE Text Blur", [em * 0.04, em * 0.04]]]; } }] }
    };
    for (var mp in MORE_PRESETS) if (MORE_PRESETS.hasOwnProperty(mp)) TEXT_PRESETS[mp] = MORE_PRESETS[mp];

    function textCtrlNames(layer, label, key) {
        var base = label, n = 1, fxs = layer.property("ADBE Effect Parade"), k = " · " + (key || "Duration");
        while (fxs.property(base + k)) { n++; base = label + " " + n; }
        return base;
    }

    // one text animator driven by an Expression Selector; props = [[matchName, value, expression?]]
    function addExprAnimator(L, name, props, based, expr) {
        var anims = L.property("ADBE Text Properties").property("ADBE Text Animators");
        anims.addProperty("ADBE Text Animator");
        var idx = anims.numProperties;
        anims.property(idx).name = name;
        for (var i = 0; i < props.length; i++) {
            try {
                var p = anims.property(idx).property("ADBE Text Animator Properties").addProperty(props[i][0]);
                if (props[i][1] !== null && props[i][1] !== undefined) p.setValue(props[i][1]);
                if (props[i][2]) p.expression = props[i][2];
            } catch (e) { }
        }
        anims.property(idx).property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
        var sel = anims.property(idx).property("ADBE Text Selectors").property(1);
        try { findProp(sel, ["ADBE Text Range Type2", "Based On"]).setValue(based); } catch (e2) { }
        need(sel, ["ADBE Text Expressible Amount", "Amount"], 2, "Expression Selector Amount").expression = expr;
        return idx;
    }

    function scaleProp(mn, v, k) {
        if (k === 1 || mn === "ADBE Text Opacity") return v;
        if (mn === "ADBE Text Scale 3D") return [100 + (v[0] - 100) * k, 100 + (v[1] - 100) * k, v[2]];
        if (v instanceof Array) { var r = []; for (var i = 0; i < v.length; i++) r.push(v[i] * k); return r; }
        return v * k;
    }

    function trackExpr(base, tk, ez, out, orderExpr) {
        var dm = tk.durMul || 1, dl = tk.delay || 0;
        var s = '// Exlo Text — ' + base + '\n' + (ez.fn || '') +
            'var D=Math.max(0.001,effect("' + base + ' · Duration")("Slider"));\n' +
            'var S=effect("' + base + ' · Stagger")("Slider");\n' +
            'var T0=effect("' + base + ' · Start")("Slider");\n' +
            'var n=textTotal, i=textIndex-1; ' + orderExpr + '\n' +
            'var t=Math.min(Math.max((time-thisLayer.startTime-T0-k*S-' + dl + '*D)/(D*' + dm + '),0),1);\n';
        if (tk.amount) s += (out ? 't=1-t;\n' : '') + tk.amount + '\n';
        else if (tk.grow) s += 'var e=' + ez.o + ';\nvar a=100*e;\n';
        else s += out ? 'var e=' + ez.i + ';\nvar a=100*e;\n' : 'var e=' + ez.o + ';\nvar a=100*(1-e);\n';
        if (tk.random) s += 'seedRandom(textIndex*' + (13 + tk.random * 7) + ',true); a*=(random()<0.5?-1:1)*random(0.45,1);\n';
        return s + '[a,a,a];';
    }

    // a mask that hugs the settled text, so letters rise from behind an invisible line
    function addRevealMask(L, base, em, endMul, out) {
        var n = 20;
        try { n = String(L.property("ADBE Text Properties").property("ADBE Text Document").value.text).length; } catch (e) { }
        var mp = L.property("ADBE Mask Parade");
        mp.addProperty("ADBE Mask Atom");
        var m = mp.property(mp.numProperties);
        m.name = base + " · Reveal";
        var ts = out ? 'thisLayer.startTime+T0-0.001' : 'thisLayer.startTime+T0+D*' + (endMul + 0.05) + '+S*' + (n + 1);
        mp.property(mp.numProperties).property("ADBE Mask Shape").expression =
            '// Exlo reveal mask: follows the text\n' +
            'var D=effect("' + base + ' · Duration")("Slider"), S=effect("' + base + ' · Stagger")("Slider"), T0=effect("' + base + ' · Start")("Slider");\n' +
            'var r=sourceRectAtTime(' + ts + ',false), E=' + em + ';\n' +
            'var x0=r.left-E*6, x1=r.left+r.width+E*6, y0=r.top-E*0.35, y1=r.top+r.height+E*0.06;\n' +
            'createPath([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],[],[],true);';
        try { mp.property(mp.numProperties).property("ADBE Mask Feather").setValue([0, em * 0.03]); } catch (e2) { }
    }

    function addTextAnimator(comp, L, pr, o) {
        var tp = L.property("ADBE Text Properties");
        var em = tp.property("ADBE Text Document").value.fontSize || 100;
        var out = o.mode === "out";
        var base = textCtrlNames(L, pr.label + (out ? " Out" : ""));
        var k = Math.max(0, num(o.intensity, 100)) / 100;
        slider(L, base + " · Duration", num(o.duration, pr.dur));
        slider(L, base + " · Stagger", num(o.stagger, pr.stag));
        slider(L, base + " · Start", comp.time - L.startTime);
        if (pr.threeD) { try { L.threeDLayer = true; } catch (e0) { } L.threeDPerChar = true; }
        var based = { chars: 1, words: 3, lines: 4 }[o.based] || pr.based;
        var tracks = pr.tracks || [{ props: pr.props }];
        var more = tp.property("ADBE Text More Options"), grouped = false, i, j;
        for (j = 0; j < tracks.length && !grouped; j++) {
            var pl = tracks[j].props(em);
            for (i = 0; i < pl.length; i++) if (/Scale|Rotation/.test(pl[i][0])) grouped = true;
        }
        if (grouped) { try { findProp(more, ["ADBE Text Anchor Point Option", "Anchor Point Grouping"]).setValue(based === 1 ? 1 : (based === 4 ? 3 : 2)); } catch (e1) { } }
        if (pr.center || pr.anchor) { try { findProp(more, ["ADBE Text Anchor Point Align", "Grouping Alignment"]).setValue(pr.anchor || [0, -50]); } catch (e2) { } }
        var orderExpr = {
            forward: 'var k=i;',
            reverse: 'var k=n-1-i;',
            center: 'var k=Math.abs(i-(n-1)/2);',
            random: 'seedRandom(i+7,true); var k=Math.floor(random(n));'
        }[o.order || "forward"] || 'var k=i;';
        var endMul = 1;
        for (j = 0; j < tracks.length; j++) {
            var tk = tracks[j], props = tk.props(em), sp = [];
            for (i = 0; i < props.length; i++) sp.push([props[i][0], scaleProp(props[i][0], props[i][1], k)]);
            var ez = EASES[tk.ease] || EASES[o.ease] || EASES[pr.ease];
            if (!tk.grow) endMul = Math.max(endMul, (tk.durMul || 1) + (tk.delay || 0));
            addExprAnimator(L, tracks.length > 1 ? base + " · " + (j + 1) : base, sp, based, trackExpr(base, tk, ez, out, orderExpr));
        }
        if (pr.mask) addRevealMask(L, base, em, endMul, out);
        return base;
    }

    function setTextColor(L, o) {
        if (!bool(o.recolor, false)) return;
        try {
            var sp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value;
            td.applyFill = true; td.fillColor = hex(o.textColor, [1, 1, 1]);
            if (sp.numKeys > 0) { for (var k = 1; k <= sp.numKeys; k++) { var kd = sp.keyValue(k); kd.applyFill = true; kd.fillColor = td.fillColor; sp.setValueAtKey(k, kd); } }
            else sp.setValue(td);
        } catch (e) { }
    }

    T.textAnim = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp), pr = TEXT_PRESETS[o.preset];
        if (!pr) throw new Error("Unknown text preset.");
        var stagL = num(o.layerStagger, 0) * comp.frameDuration;
        var t = comp.time;
        for (var i = 0; i < ls.length; i++) { comp.time = t + stagL * i; addTextAnimator(comp, ls[i], pr, o); setTextColor(ls[i], o); }
        comp.time = t;
        return pr.label + (o.mode === "out" ? " (out)" : "") + " added. Tweak Duration / Stagger / Start in Effect Controls.";
    };

    // Looping text: wave / float
    T.textWave = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], em = L.property("ADBE Text Properties").property("ADBE Text Document").value.fontSize || 100;
            setTextColor(L, o);
            var base = textCtrlNames(L, "Wave");
            slider(L, base + " · Duration", num(o.speed, 1.2));
            slider(L, base + " · Stagger", num(o.spread, 0.08));
            var anims = L.property("ADBE Text Properties").property("ADBE Text Animators");
            var an = anims.addProperty("ADBE Text Animator"); an.name = base;
            anims.property(anims.numProperties).property("ADBE Text Animator Properties").addProperty("ADBE Text Position 3D").setValue([0, -em * num(o.height, 0.15), 0]);
            if (bool(o.rotate, false)) anims.property(anims.numProperties).property("ADBE Text Animator Properties").addProperty("ADBE Text Rotation").setValue(8);
            var A = anims.property(anims.numProperties);
            A.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
            need(A.property("ADBE Text Selectors").property(1), ["ADBE Text Expressible Amount", "Amount"], 2, "Expression Selector Amount").expression =
                '// Exlo Wave\nvar P=Math.max(0.05,effect("' + base + ' · Duration")("Slider")), S=effect("' + base + ' · Stagger")("Slider");\n' +
                'var a=100*Math.sin((time/P - (textIndex-1)*S)*2*Math.PI);\n[a,a,a];';
        }
        return "Wave loop added.";
    };

    T.textDecode = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i];
            setTextColor(L, o);
            var base = textCtrlNames(L, "Decode");
            slider(L, base + " · Duration", num(o.duration, 0.6));
            slider(L, base + " · Stagger", num(o.stagger, 0.04));
            slider(L, base + " · Start", comp.time - L.startTime);
            var anims = L.property("ADBE Text Properties").property("ADBE Text Animators");
            var an = anims.addProperty("ADBE Text Animator"); an.name = base;
            anims.property(anims.numProperties).property("ADBE Text Animator Properties").addProperty("ADBE Text Character Offset").setValue(30);
            anims.property(anims.numProperties).property("ADBE Text Animator Properties").addProperty("ADBE Text Opacity").setValue(0);
            var A = anims.property(anims.numProperties);
            A.property("ADBE Text Selectors").addProperty("ADBE Text Expressible Selector");
            need(A.property("ADBE Text Selectors").property(1), ["ADBE Text Expressible Amount", "Amount"], 2, "Expression Selector Amount").expression =
                '// Exlo Decode\nvar D=effect("' + base + ' · Duration")("Slider"), S=effect("' + base + ' · Stagger")("Slider"), T0=effect("' + base + ' · Start")("Slider");\n' +
                'var lt=time-thisLayer.startTime-T0-(textIndex-1)*S;\n' +
                'if(lt<-0.25){[100,100,100];} else if(lt<D){seedRandom(Math.floor(time*24)+textIndex*31,true); var r=random(-100,100); [r,0,0];} else {[0,0,0];}';
        }
        return "Decode effect added.";
    };

    /* ---------- TEXT: short-form kinetic tools ---------- */
    // Word Pop: each word lands on its own beat, the word being said is highlighted
    T.textWordPop = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], tp = L.property("ADBE Text Properties"), em = tp.property("ADBE Text Document").value.fontSize || 100;
            setTextColor(L, o);
            var base = textCtrlNames(L, "Word Pop", "Start");
            slider(L, base + " · Words per sec", num(o.wps, 2.5));
            slider(L, base + " · Start", comp.time - L.startTime);
            slider(L, base + " · Pop", num(o.pop, 112));
            var hi = bool(o.highlight, true);
            if (hi) colorCtrl(L, base + " · Highlight", hex(o.hiColor, [1, 0.43, 0.96]));
            var more = tp.property("ADBE Text More Options");
            try { findProp(more, ["ADBE Text Anchor Point Option", "Anchor Point Grouping"]).setValue(2); } catch (e1) { }
            try { findProp(more, ["ADBE Text Anchor Point Align", "Grouping Alignment"]).setValue([0, -50]); } catch (e2) { }
            var head = 'var W=Math.max(0.1,effect("' + base + ' · Words per sec")("Slider")), T0=effect("' + base + ' · Start")("Slider");\n' +
                'var lt=time-thisLayer.startTime-T0-(textIndex-1)/W;\n';
            var style = o.style || "pop", props;
            if (style === "rise") props = [["ADBE Text Opacity", 0], ["ADBE Text Position 3D", [0, em * 0.35, 0]]];
            else if (style === "fade") props = [["ADBE Text Opacity", 0]];
            else props = [["ADBE Text Opacity", 0], ["ADBE Text Scale 3D", [55, 55, 100]]];
            addExprAnimator(L, base + " · In", props, 3, '// Exlo Word Pop\n' + head +
                'var t=Math.min(Math.max(lt/0.2,0),1);\nvar e=' + (style === "pop" ? EASES.back.o : EASES.expo.o) + ';\nvar a=100*(1-e);\n[a,a,a];');
            var hp = [["ADBE Text Scale 3D", null, 'var p=effect("' + base + ' · Pop")("Slider");[p,p,100];']];
            if (hi) hp.push(["ADBE Text Fill Color", null, 'effect("' + base + ' · Highlight")("Color");']);
            addExprAnimator(L, base + " · Active word", hp, 3, '// Exlo Word Pop: the word being said\n' + head +
                'var d=1/W, r=0.06;\nvar a=100*Math.min(Math.max(lt/r,0),1)*Math.min(Math.max((d-lt)/r,0),1);\n[a,a,a];');
        }
        return "Word Pop added. Set Words per sec to match the voice.";
    };

    // Impact Slam: any layer slams in from big, then the frame shakes
    T.textSlam = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), t = comp.time;
        var D = num(o.duration, 0.3), f = num(o.size, 170) / 100;
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], base = textCtrlNames(L, "Slam");
            slider(L, base + " · Duration", D);
            slider(L, base + " · Start", t - L.startTime);
            slider(L, base + " · Shake", num(o.shake, 28));
            var sc = tr(L, "ADBE Scale"), v = sc.value;
            var mk = function (m) { var r = []; for (var q = 0; q < v.length; q++) r.push(v[q] * m); return r; };
            keys(sc, [[t, mk(f), 33, 70], [t + D, mk(0.95), 0.1, 50], [t + D + 0.15, mk(1), 70, 33]]);
            var op = tr(L, "ADBE Opacity"), ov = op.value;
            if (ov > 0) keys(op, [[t, 0, 33, 33], [t + Math.min(0.06, D), ov, 33, 33]]);
            if (bool(o.tilt, true)) { var ro = tr(L, "ADBE Rotate Z"), rv = ro.value; keys(ro, [[t, rv - 7, 33, 70], [t + D, rv, 0.1, 50]]); }
            var gb = fx(L, "ADBE Gaussian Blur 2", base + " · Blur");
            var bl = setP(gb, ["ADBE Gaussian Blur 2-0001", "Blurriness", 1]);
            setP(gb, ["ADBE Gaussian Blur 2-0003", "Repeat Edge Pixels", 3], 1);
            if (bl) keys(bl, [[t, 30, 33, 70], [t + D, 0, 0.1, 50]]);
            try {
                var pos = tr(L, "ADBE Position");
                pos.expression = '// Exlo Slam shake\n' +
                    'var T0=thisLayer.startTime+effect("' + base + ' · Start")("Slider"), D=effect("' + base + ' · Duration")("Slider"), A=effect("' + base + ' · Shake")("Slider");\n' +
                    'var lt=time-T0-D;\n' +
                    'if(lt<0){value;}else{var k=A*Math.exp(-lt*7), x=Math.sin(lt*78)*k, y=Math.cos(lt*61)*k*0.7; value.length>2?value+[x,y,0]:value+[x,y];}';
            } catch (e3) { }
            try { L.motionBlur = true; comp.motionBlur = true; } catch (e4) { }
        }
        return "Slam added. Shake strength is in Effect Controls.";
    };

    // Stop-motion jitter: letters hop to new spots a few times a second
    T.textJitter = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], em = L.property("ADBE Text Properties").property("ADBE Text Document").value.fontSize || 100;
            setTextColor(L, o);
            var base = textCtrlNames(L, "Jitter", "FPS");
            slider(L, base + " · FPS", num(o.fps, 8));
            slider(L, base + " · Amount", num(o.amount, 100));
            var parts = [[[["ADBE Text Position 3D", [em * 0.035, 0, 0]]], 11], [[["ADBE Text Position 3D", [0, em * 0.035, 0]]], 23], [[["ADBE Text Rotation", 4]], 37]];
            for (var j = 0; j < parts.length; j++) {
                addExprAnimator(L, base + " · " + (j + 1), parts[j][0], 1, '// Exlo Jitter\n' +
                    'var f=Math.max(1,effect("' + base + ' · FPS")("Slider")), m=effect("' + base + ' · Amount")("Slider");\n' +
                    'seedRandom(textIndex*' + parts[j][1] + '+Math.floor(time*f)*97,true);\nvar a=random(-1,1)*m;\n[a,a,a];');
            }
        }
        return "Jitter added. Lower FPS = more hand-made.";
    };

    /* ---------- TEXT: 3D extrude ---------- */
    function realExtrude(comp, L, depth) {
        try {
            var want = ["ADBE Advanced 3d", "ADBE Calder"], rs = comp.renderers, ok = false;
            for (var w = 0; w < want.length && !ok; w++) for (var r = 0; r < rs.length; r++) if (rs[r] === want[w]) { comp.renderer = want[w]; ok = true; break; }
            if (!ok) return false;
            L.property("ADBE Extrsn Options Group").property("ADBE Extrsn Depth").setValue(depth);
            return true;
        } catch (e) { return false; }
    }
    function stackExtrude(comp, L, depth, n, side, shade) {
        var isText = L instanceof TextLayer;
        for (var i = n; i >= 1; i--) {
            var c = L.duplicate();
            c.name = L.name + " · depth " + (i < 10 ? "0" : "") + i;
            try { var st = c.property("ADBE Layer Styles"); if (st) st.enabled = false; } catch (e1) { }
            c.parent = L;
            var tg = c.property("ADBE Transform Group"), z = Math.round(depth * i / n * 100) / 100;
            var links = [["ADBE Anchor Point", "parent.transform.anchorPoint;"],
                ["ADBE Position", "var a=parent.transform.anchorPoint; [a[0],a[1],(a.length>2?a[2]:0)+" + z + "];"],
                ["ADBE Scale", "[100,100,100];"], ["ADBE Orientation", "[0,0,0];"], ["ADBE Rotate X", "0;"], ["ADBE Rotate Y", "0;"], ["ADBE Rotate Z", "0;"],
                ["ADBE Opacity", "parent.transform.opacity;"]];
            for (var k = 0; k < links.length; k++) {
                try { var p = tg.property(links[k][0]); if (p.dimensionsSeparated) p.dimensionsSeparated = false; p.expression = links[k][1]; } catch (e2) { }
            }
            if (isText) { try { c.property("ADBE Text Properties").property("ADBE Text Document").expression = "parent.text.sourceText;"; } catch (e3) { } }
            var m = 1 - shade * i / n, f = fx(c, "ADBE Fill", "Depth Shade");
            setP(f, ["Color", "ADBE Fill-0002", 3], [side[0] * m, side[1] * m, side[2] * m]);
            c.moveAfter(L);
            try { c.shy = true; c.selected = false; } catch (e4) { }
        }
    }
    T.textExtrude = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), real = 0;
        var depth = num(o.depth, 40), n = Math.max(2, Math.min(60, Math.round(num(o.layers, 20))));
        var side = hex(o.sideColor, [0.23, 0.23, 0.27]), shade = Math.min(0.95, num(o.shade, 55) / 100);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i];
            try { L.threeDLayer = true; } catch (e0) { }
            if (o.engine === "real" && realExtrude(comp, L, depth)) real++;
            else stackExtrude(comp, L, depth, n, side, shade);
            if (bool(o.turn, true)) {
                var b = textCtrlNames(L, "Extrude", "Turn");
                slider(L, b + " · Turn", num(o.angle, 25));
                slider(L, b + " · Period", num(o.period, 6));
                var head = 'var A=effect("' + b + ' · Turn")("Slider"), P=Math.max(0.1,effect("' + b + ' · Period")("Slider"));\n';
                try { tr(L, "ADBE Rotate Y").expression = '// Exlo Extrude turn\n' + head + 'value+A*Math.sin(time*2*Math.PI/P);'; } catch (e1) { }
                try { tr(L, "ADBE Rotate X").expression = '// Exlo Extrude tilt\n' + head + 'value+A*0.3*Math.sin(time*Math.PI/P+1);'; } catch (e2) { }
            }
        }
        restoreSelection(comp, ls);
        return real ? "Real extrusion on " + real + " layer(s) (Advanced 3D renderer). Add a light for shaded sides." :
            "3D extrude built from " + n + " depth layers (shy, linked to your layer). Edit the text and the depth follows.";
    };

    /* ---------- FX: real glow, bloom, halation, light leak ---------- */
    // a copy of L that follows it exactly (parented, transforms + text linked); effects and styles stripped
    function linkedCopy(L, name) {
        var c = L.duplicate();
        c.name = name;
        var ep = c.property("ADBE Effect Parade");
        for (var e = ep.numProperties; e >= 1; e--) { try { ep.property(e).remove(); } catch (e0) { } }
        try { var st = c.property("ADBE Layer Styles"); if (st) st.enabled = false; } catch (e1) { }
        c.parent = L;
        var tg = c.property("ADBE Transform Group");
        var links = [["ADBE Anchor Point", "parent.transform.anchorPoint;"],
            ["ADBE Position", "var a=parent.transform.anchorPoint; value.length>2?[a[0],a[1],a.length>2?a[2]:0]:[a[0],a[1]];"],
            ["ADBE Scale", "value.length>2?[100,100,100]:[100,100];"], ["ADBE Orientation", "[0,0,0];"],
            ["ADBE Rotate X", "0;"], ["ADBE Rotate Y", "0;"], ["ADBE Rotate Z", "0;"]];
        for (var k = 0; k < links.length; k++) {
            try { var p = tg.property(links[k][0]); if (p.dimensionsSeparated) p.dimensionsSeparated = false; p.expression = links[k][1]; } catch (e2) { }
        }
        if (L instanceof TextLayer) { try { c.property("ADBE Text Properties").property("ADBE Text Document").expression = "parent.text.sourceText;"; } catch (e3) { } }
        c.moveAfter(L);
        try { c.shy = true; c.selected = false; } catch (e4) { }
        return c;
    }

    // Glow: 3 blurred copies added under the layer (tight, medium, wide) = natural exponential falloff, white-hot core stays sharp
    T.realGlow = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true));
        var col = hex(o.color, [1, 0.62, 0.3]), keep = bool(o.original, false);
        var passes = [[0.06, 1.0, "core"], [0.3, 0.75, "mid"], [1, 0.5, "wide"]];
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], b = textCtrlNames(L, "Glow", "Radius");
            slider(L, b + " · Radius", num(o.radius, 60));
            slider(L, b + " · Strength", num(o.strength, 100));
            var ref = 'parent.effect("' + b + ' · ';
            for (var g = passes.length - 1; g >= 0; g--) {
                var c = linkedCopy(L, L.name + " · " + b.toLowerCase() + " " + passes[g][2]);
                if (!keep) {
                    var f = fx(c, "ADBE Fill", "Glow Colour");
                    setP(f, ["Color", "ADBE Fill-0002", 3], passes[g][2] === "core" ? [Math.min(1, col[0] * 0.4 + 0.6), Math.min(1, col[1] * 0.4 + 0.6), Math.min(1, col[2] * 0.4 + 0.6)] : col);
                }
                var gb = fx(c, "ADBE Gaussian Blur 2", "Glow Blur");
                setP(gb, ["ADBE Gaussian Blur 2-0001", "Blurriness", 1], null, ref + 'Radius")("Slider")*' + passes[g][0] + ';');
                setP(gb, ["ADBE Gaussian Blur 2-0003", "Repeat Edge Pixels", 3], 0);
                c.blendingMode = BlendingMode.ADD;
                try { c.property("ADBE Transform Group").property("ADBE Opacity").expression = 'Math.min(100, parent.transform.opacity*' + ref + 'Strength")("Slider")/100*' + passes[g][1] + ');'; } catch (e1) { }
            }
        }
        restoreSelection(comp, ls);
        return "Glow added: Radius and Strength are on your layer. The glow layers are shy and follow it.";
    };

    function glo(L, name, thr, rad, inten, colA, colB) {
        var g = fx(L, "ADBE Glo2", name);
        setP(g, ["ADBE Glo2-0002", "Glow Threshold", 2], thr);
        setP(g, ["ADBE Glo2-0003", "Glow Radius", 3], rad);
        setP(g, ["ADBE Glo2-0004", "Glow Intensity", 4], inten);
        if (colA) {
            setP(g, ["ADBE Glo2-0007", "Glow Colors", 7], 2);
            setP(g, ["ADBE Glo2-0012", "Color A", 12], colA);
            setP(g, ["ADBE Glo2-0013", "Color B", 13], colB || colA);
        }
        return g;
    }

    // Light Bloom: highlights of the whole picture bleed softly (adjustment layer)
    T.lightBloom = function (o) {
        var comp = activeComp(), l = addSolid(comp, uniqueName(comp, "Exlo Bloom"), [1, 1, 1], true);
        var th = num(o.threshold, 70), r = num(o.radius, 80), s2 = num(o.strength, 60) / 100;
        glo(l, "Bloom tight", th, r * 0.15, s2 * 0.6);
        glo(l, "Bloom wide", th, r, s2 * 0.45);
        return "Bloom added as an adjustment layer. Raise Threshold if too much glows.";
    };

    // Halation: the red-orange glow film gives around bright edges
    T.halation = function (o) {
        var comp = activeComp(), l = addSolid(comp, uniqueName(comp, "Exlo Halation"), [1, 1, 1], true);
        var c = hex(o.color, [1, 0.24, 0.1]);
        glo(l, "Halation", num(o.threshold, 78), num(o.radius, 18), num(o.strength, 50) / 100 * 1.4, c, [Math.min(1, c[0]), Math.min(1, c[1] + 0.25), c[2]]);
        return "Halation added as an adjustment layer.";
    };

    // Light Leak: drifting warm light, screened over the picture, fades in and out at the playhead
    T.lightLeak = function (o) {
        var comp = activeComp(), t = comp.time, D = num(o.duration, 2);
        var l = addSolid(comp, uniqueName(comp, "Exlo Light Leak"), [0, 0, 0], false);
        var w = comp.width, h = comp.height, ca = hex(o.colorA, [1, 0.45, 0.12]), cb = hex(o.colorB, [1, 0.12, 0.2]);
        var g = fx(l, "ADBE 4ColorGradient", "Leak");
        setP(g, ["ADBE 4ColorGradient-0001", 1], null, 'wiggle(0.35,' + Math.round(w * 0.25) + ',1,0.5,[' + Math.round(w * 0.1) + ',' + Math.round(h * 0.2) + ']);');
        setP(g, ["ADBE 4ColorGradient-0002", 2], ca);
        setP(g, ["ADBE 4ColorGradient-0003", 3], null, 'wiggle(0.3,' + Math.round(w * 0.2) + ',1,0.5,[' + Math.round(w * 0.35) + ',' + Math.round(h * 0.75) + ']);');
        setP(g, ["ADBE 4ColorGradient-0004", 4], cb);
        setP(g, ["ADBE 4ColorGradient-0005", 5], [w * 1.1, h * 0.1]);
        setP(g, ["ADBE 4ColorGradient-0006", 6], [0, 0, 0]);
        setP(g, ["ADBE 4ColorGradient-0007", 7], [w * 0.95, h * 1.1]);
        setP(g, ["ADBE 4ColorGradient-0008", 8], [0, 0, 0]);
        setP(g, ["ADBE 4ColorGradient-0009", 9], 400);
        var b = fx(l, "ADBE Gaussian Blur 2", "Soften");
        setP(b, ["ADBE Gaussian Blur 2-0001", 1], Math.round(w * 0.05));
        setP(b, ["ADBE Gaussian Blur 2-0003", 3], 1);
        l.blendingMode = BlendingMode.SCREEN;
        var op = tr(l, "ADBE Opacity"), s2 = num(o.strength, 80);
        keys(op, [[t, 0, 60, 60], [t + D * 0.35, s2, 60, 60], [t + D, 0, 60, 60]]);
        l.inPoint = t; l.outPoint = t + D;
        return "Light leak added at the playhead (" + D + " s).";
    };

    /* ---------- MOTION ENGINE for any selected layer ---------- */
    function tr(l, mn) { return l.property("ADBE Transform Group").property(mn); }
    // keys: [[time, value, inInfluence, outInfluence]]
    function keys(prop, list) {
        var idx = [];
        for (var i = 0; i < list.length; i++) idx.push(prop.addKey(list[i][0]));
        for (var j = 0; j < list.length; j++) {
            var k = prop.nearestKeyIndex(list[j][0]);
            prop.setValueAtKey(k, list[j][1]);
        }
        for (var m = 0; m < list.length; m++) {
            var kk = prop.nearestKeyIndex(list[m][0]);
            easeKey(prop, kk, list[m][2] === undefined ? 75 : list[m][2], list[m][3] === undefined ? 75 : list[m][3]);
            if (list[m][4] === "hold") prop.setInterpolationTypeAtKey(kk, prop.keyInInterpolationType(kk), KeyframeInterpolationType.HOLD);
        }
        if (prop.isSpatial) {
            var z = prop.value.length === 3 ? [0, 0, 0] : [0, 0];
            for (var s = 1; s <= prop.numKeys; s++) { try { prop.setSpatialAutoBezierAtKey(s, false); prop.setSpatialTangentsAtKey(s, z, z); } catch (e) { } }
        }
    }
    function mul(v, f) { var r = []; for (var i = 0; i < v.length; i++) r.push(v[i] * f); return r; }
    function add(v, d) { var r = v.slice(0); for (var i = 0; i < d.length; i++) r[i] += d[i]; return r; }
    function sizeOf(l, comp) {
        try { var r = l.sourceRectAtTime(comp.time, false), s = tr(l, "ADBE Scale").value; return [r.width * s[0] / 100, r.height * s[1] / 100]; } catch (e) { return [comp.width / 3, comp.height / 3]; }
    }
    function pos(l) {
        var p = tr(l, "ADBE Position");
        if (p.dimensionsSeparated) throw new Error("Un-separate Position dimensions on \"" + l.name + "\" first.");
        return p;
    }
    function fade(l, t, d, out) {
        var op = tr(l, "ADBE Opacity"), v = op.valueAtTime(t, false);
        if (out) keys(op, [[t + d * 0.4, v, 60, 60], [t + d, 0, 80, 40]]);
        else keys(op, [[t, 0, 40, 60], [t + d * 0.6, v, 80, 40]]);
    }
    function blurKeys(l, t, d, amt, out) {
        var b = fx(l, "ADBE Gaussian Blur 2", out ? "Blur Out" : "Blur In");
        setP(b, ["ADBE Gaussian Blur 2-0003", 3], 0);
        var p = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties).property(1);
        if (out) keys(p, [[t, 0, 30, 30], [t + d, amt, 90, 30]]); else keys(p, [[t, amt, 30, 30], [t + d, 0, 90, 30]]);
    }
    function scaleTo(v, f) { var r = v.slice(0); r[0] = v[0] * f; r[1] = v[1] * f; return r; }

    var MOTION = {
        // ---- IN ----
        smoothIn: function (l, t, d, o, c) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, scaleTo(v, 0.85), 30, 30], [t + d, v, 90, 30]]); var p = pos(l), pv = p.valueAtTime(t, false); keys(p, [[t, add(pv, [0, sizeOf(l, c)[1] * 0.15]), 30, 30], [t + d, pv, 90, 30]]); fade(l, t, d); if (bool(o.blur, true)) blurKeys(l, t, d * 0.8, 20); },
        popIn: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, scaleTo(v, 0), 30, 45], [t + d * 0.55, scaleTo(v, 1.1), 60, 60], [t + d * 0.8, scaleTo(v, 0.97), 60, 60], [t + d, v, 70, 30]]); fade(l, t, d * 0.5); },
        zoomIn: function (l, t, d, o) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, scaleTo(v, 2.2), 30, 30], [t + d, v, 92, 30]]); fade(l, t, d * 0.7); blurKeys(l, t, d, 40); },
        rotateIn: function (l, t, d) { var r = tr(l, "ADBE Rotate Z"), v = r.valueAtTime(t, false); keys(r, [[t, v - 90, 30, 30], [t + d, v, 90, 30]]); var s = tr(l, "ADBE Scale"), sv = s.valueAtTime(t, false); keys(s, [[t, scaleTo(sv, 0.4), 30, 30], [t + d, sv, 90, 30]]); fade(l, t, d * 0.6); },
        swingIn: function (l, t, d) { var r = tr(l, "ADBE Rotate Z"), v = r.valueAtTime(t, false); keys(r, [[t, v - 25, 30, 40], [t + d * 0.5, v + 7, 60, 60], [t + d * 0.78, v - 2.5, 60, 60], [t + d, v, 70, 30]]); fade(l, t, d * 0.4); },
        dropIn: function (l, t, d, o, c) { var p = pos(l), v = p.valueAtTime(t, false), h = sizeOf(l, c)[1]; keys(p, [[t, add(v, [0, -Math.max(h, c.height * 0.4)]), 0, 10], [t + d * 0.45, v, 10, 0], [t + d * 0.65, add(v, [0, -h * 0.12]), 70, 70], [t + d * 0.82, v, 10, 0], [t + d * 0.92, add(v, [0, -h * 0.03]), 70, 70], [t + d, v, 10, 30]]); fade(l, t, d * 0.25); },
        slideIn: function (l, t, d, o, c) { var p = pos(l), v = p.valueAtTime(t, false), dir = o.direction || "left", dist = num(o.distance, c.width * 0.25), off = { left: [-dist, 0], right: [dist, 0], up: [0, -dist], down: [0, dist] }[dir]; keys(p, [[t, add(v, off), 30, 30], [t + d, v, 92, 30]]); fade(l, t, d * 0.6); l.motionBlur = true; c.motionBlur = true; },
        blurIn: function (l, t, d) { blurKeys(l, t, d, 60); fade(l, t, d * 0.7); var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, scaleTo(v, 1.06), 30, 30], [t + d, v, 90, 30]]); },
        wipeIn: function (l, t, d, o) { var w = fx(l, "ADBE Linear Wipe", "Wipe In"); var ang = { left: 270, right: 90, up: 0, down: 180 }[o.direction || "left"]; setP(w, ["ADBE Linear Wipe-0002", "Wipe Angle", 2], ang); setP(w, ["ADBE Linear Wipe-0003", "Feather", 3], num(o.feather, 80)); var p = l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties).property(1); keys(p, [[t, 100, 30, 30], [t + d, 0, 88, 30]]); },
        irisIn: function (l, t, d, o, c) { var r = l.sourceRectAtTime(t, false); var m = l.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"); m.name = "Iris"; m.property("ADBE Mask Shape").setValue(ellipseShape(r.left + r.width / 2, r.top + r.height / 2, 1, 1)); m.property("ADBE Mask Feather").setValue([num(o.feather, 40), num(o.feather, 40)]); var e = l.property("ADBE Mask Parade").property(l.property("ADBE Mask Parade").numProperties).property("ADBE Mask Offset"); keys(e, [[t, 0, 30, 30], [t + d, Math.sqrt(r.width * r.width + r.height * r.height) / 2 + num(o.feather, 40), 90, 30]]); },
        flipIn: function (l, t, d) { l.threeDLayer = true; var r = tr(l, "ADBE Rotate Y"), v = r.valueAtTime(t, false); keys(r, [[t, v + 90, 30, 30], [t + d, v, 90, 30]]); fade(l, t, d * 0.5); },
        riseIn: function (l, t, d, o, c) { var p = pos(l), v = p.valueAtTime(t, false); keys(p, [[t, add(v, [0, sizeOf(l, c)[1] * 0.5 + 40]), 30, 30], [t + d, v, 92, 30]]); fade(l, t, d * 0.6); },
        // ---- OUT ----
        smoothOut: function (l, t, d, o, c) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, v, 30, 85], [t + d, scaleTo(v, 0.85), 30, 30]]); fade(l, t, d, true); if (bool(o.blur, true)) blurKeys(l, t + d * 0.2, d * 0.8, 20, true); },
        popOut: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, v, 30, 60], [t + d * 0.35, scaleTo(v, 1.1), 60, 60], [t + d, scaleTo(v, 0), 85, 30]]); fade(l, t, d, true); },
        zoomOut: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, v, 30, 90], [t + d, scaleTo(v, 2.2), 30, 30]]); fade(l, t, d, true); blurKeys(l, t, d, 40, true); },
        slideOut: function (l, t, d, o, c) { var p = pos(l), v = p.valueAtTime(t, false), dir = o.direction || "left", dist = num(o.distance, c.width * 0.25), off = { left: [-dist, 0], right: [dist, 0], up: [0, -dist], down: [0, dist] }[dir]; keys(p, [[t, v, 30, 90], [t + d, add(v, off), 30, 30]]); fade(l, t, d, true); l.motionBlur = true; c.motionBlur = true; },
        blurOut: function (l, t, d) { blurKeys(l, t, d, 60, true); fade(l, t, d, true); },
        fadeOut: function (l, t, d) { fade(l, t, d, true); },
        // ---- EMPHASIS ----
        pulse: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, v, 60, 60], [t + d * 0.35, scaleTo(v, 1.12), 70, 70], [t + d, v, 80, 40]]); },
        wobble: function (l, t, d) { var r = tr(l, "ADBE Rotate Z"), v = r.valueAtTime(t, false); keys(r, [[t, v, 50, 50], [t + d * 0.2, v - 10, 60, 60], [t + d * 0.4, v + 8, 60, 60], [t + d * 0.6, v - 5, 60, 60], [t + d * 0.8, v + 2, 60, 60], [t + d, v, 70, 40]]); },
        jelly: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); var sq = function (x, y) { var r = v.slice(0); r[0] = v[0] * x; r[1] = v[1] * y; return r; }; keys(s, [[t, v, 50, 50], [t + d * 0.25, sq(1.22, 0.8), 60, 60], [t + d * 0.45, sq(0.85, 1.15), 60, 60], [t + d * 0.65, sq(1.07, 0.94), 60, 60], [t + d * 0.82, sq(0.97, 1.03), 60, 60], [t + d, v, 70, 40]]); },
        hitShake: function (l, t, d, o, c) { var p = pos(l), v = p.valueAtTime(t, false), a = num(o.distance, 30), list = [[t, v, 40, 40]]; for (var i = 1; i < 8; i++) { var f = (1 - i / 8); list.push([t + d * i / 8, add(v, [(i % 2 ? 1 : -1) * a * f, ((i * 7) % 3 - 1) * a * 0.4 * f]), 40, 40]); } list.push([t + d, v, 60, 40]); keys(p, list); },
        heartbeat: function (l, t, d) { var s = tr(l, "ADBE Scale"), v = s.valueAtTime(t, false); keys(s, [[t, v, 60, 60], [t + d * 0.15, scaleTo(v, 1.15), 60, 60], [t + d * 0.3, v, 60, 60], [t + d * 0.45, scaleTo(v, 1.1), 60, 60], [t + d, v, 80, 40]]); },
        spinOnce: function (l, t, d) { var r = tr(l, "ADBE Rotate Z"), v = r.valueAtTime(t, false); keys(r, [[t, v, 30, 75], [t + d, v + 360, 90, 30]]); }
    };

    T.motion = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), fn = MOTION[o.preset];
        if (!fn) throw new Error("Unknown motion preset.");
        ls.sort(function (a, b) { return a.index - b.index; });
        var d = num(o.duration, 0.8), stag = num(o.stagger, 0) * comp.frameDuration, t = comp.time;
        for (var i = 0; i < ls.length; i++) fn(ls[i], t + stag * i, d, o, comp);
        return ls.length + " layer(s) animated. Keys start at the playhead.";
    };

    /* ---------- TRANSITIONS (adjustment layer centred on the playhead / cut) ---------- */
    function transitionLayer(comp, name, frames) {
        var t = comp.time, h = frames * comp.frameDuration / 2;
        var l = addSolid(comp, uniqueName(comp, name), [1, 1, 1], true);
        l.inPoint = Math.max(0, t - h); l.outPoint = Math.min(comp.duration, t + h);
        l.label = 14;
        return { l: l, t: t, a: Math.max(0, t - h), b: Math.min(comp.duration, t + h) };
    }
    function tileAndTransform(l) {
        var mt = fx(l, "ADBE Tile", "Mirror Tile");
        setP(mt, ["Output Width", "ADBE Tile-0004", 4], 300);
        setP(mt, ["Output Height", "ADBE Tile-0005", 5], 300);
        setP(mt, ["Mirror Edges", "ADBE Tile-0006", 6], 1);
        var t = fx(l, "ADBE Geometry2", "Transition");
        setP(t, ["Use Composition\u2019s Shutter Angle", "Use Composition's Shutter Angle", "ADBE Geometry2-0009", 10], 0);
        setP(t, ["Shutter Angle", "ADBE Geometry2-0010", 11], 360);
        return l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties);
    }
    var FRAME = function (c) { return c.frameDuration; };
    var TRANS = {
        zoom: function (c, o) {
            var x = transitionLayer(c, "Exlo Zoom Transition", num(o.frames, 16)), T = tileAndTransform(x.l);
            var s = need(T, ["Scale Height", "Scale", "ADBE Geometry2-0003"], 4, "Transform Scale");
            try { need(T, ["ADBE Geometry2-0011", "Uniform Scale"], 3).setValue(1); } catch (e) { }
            keys(s, [[x.a, 100, 30, 10], [x.t - FRAME(c), 400, 95, 30, "hold"], [x.t, 35, 30, 95], [x.b, 100, 85, 30]]);
            return x;
        },
        whip: function (c, o) {
            var x = transitionLayer(c, "Exlo Whip Pan", num(o.frames, 12)), T = tileAndTransform(x.l);
            var p = need(T, ["ADBE Geometry2-0002", "Position"], 2, "Transform Position"), cx = c.width / 2, cy = c.height / 2, dir = o.direction === "right" ? 1 : -1;
            keys(p, [[x.a, [cx, cy], 30, 10], [x.t - FRAME(c), [cx + dir * c.width, cy], 95, 30, "hold"], [x.t, [cx - dir * c.width, cy], 30, 95], [x.b, [cx, cy], 85, 30]]);
            return x;
        },
        spin: function (c, o) {
            var x = transitionLayer(c, "Exlo Spin Transition", num(o.frames, 16)), T = tileAndTransform(x.l);
            var r = need(T, ["ADBE Geometry2-0007", "Rotation"], 8, "Transform Rotation"), dir = o.direction === "right" ? 1 : -1;
            keys(r, [[x.a, 0, 30, 10], [x.t - FRAME(c), 180 * dir, 95, 30, "hold"], [x.t, -180 * dir, 30, 95], [x.b, 0, 85, 30]]);
            return x;
        },
        blur: function (c, o) {
            var x = transitionLayer(c, "Exlo Blur Transition", num(o.frames, 14));
            var b = fx(x.l, "ADBE Gaussian Blur 2", "Blur"); setP(b, ["ADBE Gaussian Blur 2-0003", 3], 1);
            keys(x.l.property("ADBE Effect Parade").property(1).property(1), [[x.a, 0, 30, 30], [x.t, num(o.amount, 120), 70, 70], [x.b, 0, 30, 30]]);
            var e = fx(x.l, "ADBE Exposure2", "Bloom");
            try { keys(findProp(x.l.property("ADBE Effect Parade").property(2), ["ADBE Exposure2-0003", "Exposure"], true), [[x.a, 0, 30, 30], [x.t, 0.8, 70, 70], [x.b, 0, 30, 30]]); } catch (e2) { }
            return x;
        },
        flash: function (c, o) {
            var t = c.time, h = num(o.frames, 10) * c.frameDuration / 2;
            var l = c.layers.addSolid(hex(o.color, [1, 1, 1]), uniqueName(c, "Exlo Flash"), c.width, c.height, c.pixelAspect, c.duration);
            l.inPoint = Math.max(0, t - h); l.outPoint = t + h * 1.6; l.blendingMode = BlendingMode.ADD; l.label = 14;
            keys(tr(l, "ADBE Opacity"), [[t - h, 0, 30, 30], [t, 100, 80, 20], [t + h * 1.6, 0, 70, 30]]);
            return { l: l };
        },
        glitch: function (c, o) {
            var x = transitionLayer(c, "Exlo Glitch", num(o.frames, 10)), T = tileAndTransform(x.l);
            var p = need(T, ["ADBE Geometry2-0002", "Position"], 2, "Transform Position");
            p.expression = '// Exlo Glitch\nseedRandom(Math.floor(time*30),true);\nvalue+[random(-1,1)*thisComp.width*0.05, random(-1,1)*10];';
            var ca = fx(x.l, "ADBE Geometry2", "Jitter");
            need(ca, ["Scale Height", "Scale", "ADBE Geometry2-0003"], 4, "Transform Scale").expression = 'seedRandom(Math.floor(time*30)+5,true); random(100,115);';
            return x;
        }
    };

    T.transition = function (o) {
        var comp = activeComp(), f = TRANS[o.preset];
        if (!f) throw new Error("Unknown transition.");
        var x = f(comp, o);
        try { selectOnly(comp, x.l); } catch (e) { }
        return "Transition placed on the playhead. Put the playhead on your cut first.";
    };

    /* ---------- GLOW & SHADOW ---------- */
    T.proGlow = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true);
        var R = num(o.radius, 40), I = num(o.intensity, 1), tint = o.tint ? hex(o.color, [1, 0.42, 0.96]) : null;
        var passes = [[0.15, 0.9], [0.5, 0.7], [1.5, 0.55], [4, 0.45], [10, 0.35]];
        for (var i = 0; i < ls.length; i++) {
            for (var g = 0; g < passes.length; g++) {
                var gl = fx(ls[i], "ADBE Glo2", "Pro Glow " + (g + 1));
                setP(gl, ["Glow Threshold", "ADBE Glo2-0002", 2], num(o.threshold, 25));
                setP(gl, ["Glow Radius", "ADBE Glo2-0003", 3], R * passes[g][0]);
                setP(gl, ["Glow Intensity", "ADBE Glo2-0004", 4], I * passes[g][1]);
                if (tint) {
                    setP(gl, ["Glow Colors"], 2);
                    setP(gl, ["Color A"], tint);
                    setP(gl, ["Color B"], [Math.min(1, tint[0] * 0.6 + 0.4), Math.min(1, tint[1] * 0.6 + 0.4), Math.min(1, tint[2] * 0.6 + 0.4)]);
                }
            }
        }
        return "Pro glow (5-pass) added to " + ls.length + " layer(s).";
    };

    T.proShadow = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true));
        var dist = num(o.distance, 30), soft = num(o.softness, 80), op = num(o.opacity, 45), ang = num(o.angle, 90), sc = hex(o.color, [0, 0, 0]).concat([1]);
        for (var i = 0; i < ls.length; i++) {
            // contact shadow (tight, darker) as an effect
            var d = fx(ls[i], "ADBE Drop Shadow", "Contact Shadow");
            setP(d, ["ADBE Drop Shadow-0001", "Shadow Color", 1], sc);
            setP(d, ["ADBE Drop Shadow-0002", "Opacity", 2], op * 0.6 * 2.55);
            setP(d, ["ADBE Drop Shadow-0003", "Direction", 3], 180 - ang + 90);
            setP(d, ["ADBE Drop Shadow-0004", "Distance", 4], dist * 0.15);
            setP(d, ["ADBE Drop Shadow-0005", "Softness", 5], soft * 0.15);
            // ambient shadow (big & soft) as a layer style
            if (!addStyle(comp, ls[i], "dropShadow", { color: sc, opacity: op, useGlobalAngle: 0, localLightingAngle: ang, distance: dist, blur: soft, chokeMatte: 0 })) {
                var d2 = fx(ls[i], "ADBE Drop Shadow", "Ambient Shadow");
                setP(d2, ["ADBE Drop Shadow-0001", "Shadow Color", 1], sc);
                setP(d2, ["ADBE Drop Shadow-0002", "Opacity", 2], op * 2.55);
                setP(d2, ["ADBE Drop Shadow-0004", "Distance", 4], dist);
                setP(d2, ["ADBE Drop Shadow-0005", "Softness", 5], soft);
            }
        }
        restoreSelection(comp, ls);
        return "Realistic 2-layer shadow added to " + ls.length + " layer(s).";
    };

    T.softOuterGlow = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), n = 0;
        for (var i = 0; i < ls.length; i++) {
            if (addStyle(comp, ls[i], "outerGlow", { color: hex(o.color, [1, 0.42, 0.96]).concat([1]), opacity: num(o.opacity, 75), blur: num(o.size, 40), chokeMatte: num(o.spread, 0) })) n++;
        }
        restoreSelection(comp, ls);
        if (!n) throw new Error("Couldn't add layer styles. Make the comp panel active once and try again.");
        return "Outer glow style added to " + n + " layer(s).";
    };

    T.glassEdges = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true));
        for (var i = 0; i < ls.length; i++) glassSurface(comp, ls[i], o);
        restoreSelection(comp, ls);
        return "Glass edge styling added (inner glow, bevel, stroke, shadow).";
    };

    T.lightSweep = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true), t = comp.time, d = num(o.duration, 1.2);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i], r = l.sourceRectAtTime(t, false);
            var e = fx(l, "CC Light Sweep", "Shine");
            setP(e, ["Direction", "CC Light Sweep-0002", 2], num(o.angle, -25));
            setP(e, ["Width", "CC Light Sweep-0004", 4], num(o.width, 60));
            setP(e, ["Sweep Intensity", "CC Light Sweep-0005", 5], num(o.intensity, 60));
            setP(e, ["Edge Intensity", "CC Light Sweep-0006", 6], 40);
            setP(e, ["Light Color", "CC Light Sweep-0008", 8], hex(o.color, [1, 1, 1]).concat([1]));
            var c = need(l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties), ["Center", "CC Light Sweep-0001"], 1, "Light Sweep Center");
            var y = r.top + r.height / 2;
            keys(c, [[t, [r.left - r.width * 0.3, y], 40, 40], [t + d, [r.left + r.width * 1.3, y], 60, 40]]);
        }
        return "Light sweep added to " + ls.length + " layer(s).";
    };

    /* ---------- PLUGIN HUB ---------- */
    function jsonEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n\t]/g, " "); }
    function effectsJSON() {
        var e = app.effects, parts = [];
        for (var i = 0; i < e.length; i++) {
            parts.push('["' + jsonEsc(e[i].displayName) + '","' + jsonEsc(e[i].matchName) + '","' + jsonEsc(e[i].category) + '"]');
        }
        return "[" + parts.join(",") + "]";
    }
    T.applyEffect = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, false), target = [];
        for (var i = 0; i < ls.length; i++) target.push(ls[i]);
        if (!target.length) { var a = addSolid(comp, uniqueName(comp, o.name || "Effect"), [1, 1, 1], true); target.push(a); }
        for (var j = 0; j < target.length; j++) {
            var e = target[j].property("ADBE Effect Parade").addProperty(o.matchName);
            if (o.params) for (var k in o.params) if (o.params.hasOwnProperty(k)) setP(e, [k], o.params[k]);
        }
        return (o.name || "Effect") + " applied to " + target.length + " layer(s)" + (ls.length ? "" : " (new adjustment layer)") + ".";
    };

    /* ==========================================================
       V3 — CURVES, ELEMENTS, 3D, BACKGROUNDS, SYNC & CAPTIONS
       ========================================================== */

    function q(s) { return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"'); }
    function layerRef(l) { return 'thisComp.layer("' + q(l.name) + '")'; }
    function shapeGroup(layer, name) {
        var g = layer.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        g.name = name;
        return layer.property("ADBE Root Vectors Group").property(layer.property("ADBE Root Vectors Group").numProperties);
    }
    function grpAdd(g, mn) { return g.property("ADBE Vectors Group").addProperty(mn); }
    function addStroke(g, rgb, w, op) {
        var s = grpAdd(g, "ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(rgb);
        s.property("ADBE Vector Stroke Width").setValue(w);
        s.property("ADBE Vector Stroke Opacity").setValue(op === undefined ? 100 : op);
        try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) { }
        return s;
    }
    function addFill(g, rgb, op) {
        var f = grpAdd(g, "ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(rgb);
        f.property("ADBE Vector Fill Opacity").setValue(op === undefined ? 100 : op);
        return f;
    }
    function pathShape(verts, closed, ins, outs) {
        var s = new Shape();
        s.vertices = verts;
        var z = []; for (var i = 0; i < verts.length; i++) z.push([0, 0]);
        s.inTangents = ins || z; s.outTangents = outs || z; s.closed = !!closed;
        return s;
    }
    function addPath(g, shape) {
        var p = grpAdd(g, "ADBE Vector Shape - Group");
        p.property("ADBE Vector Shape").setValue(shape);
        return p;
    }
    function addTrim(g) { return grpAdd(g, "ADBE Vector Filter - Trim"); }
    function centerOf(comp) { return [comp.width / 2, comp.height / 2]; }
    function firstSelected(comp) { var s = comp.selectedLayers; return (s && s.length) ? s[0] : null; }
    function boundsExpr(ref) {
        // comp-space centre & size of a layer (follows scale and animated text)
        return 'var L=' + ref + '; var r=L.sourceRectAtTime(time,false); var s=L.transform.scale/100;' +
            'var c=L.toComp([r.left+r.width/2, r.top+r.height/2]); var W=r.width*Math.abs(s[0]); var H=r.height*Math.abs(s[1]);';
    }
    function smoothKeys(prop, list) { keys(prop, list); }
    function layerCenter(comp, l) {
        try { var r = l.sourceRectAtTime(comp.time, false); return l.sourceRectAtTime ? toCompPoint(l, [r.left + r.width / 2, r.top + r.height / 2]) : centerOf(comp); }
        catch (e) { return centerOf(comp); }
    }
    function toCompPoint(l, p) {
        // approximate layer->comp mapping for unparented 2D layers (no rotation)
        var a = tr(l, "ADBE Anchor Point").value, pos = tr(l, "ADBE Position").value, s = tr(l, "ADBE Scale").value;
        return [pos[0] + (p[0] - a[0]) * s[0] / 100, pos[1] + (p[1] - a[1]) * s[1] / 100];
    }

    /* ---------- CURVE EDITOR: apply a cubic-bezier to selected keyframes ---------- */
    T.applyCurve = function (o) {
        var x1 = Math.min(Math.max(num(o.x1, 0.25), 0.001), 1), y1 = num(o.y1, 0.1);
        var x2 = Math.min(Math.max(num(o.x2, 0.25), 0), 0.999), y2 = num(o.y2, 1);
        var comp = activeComp(), pairs = 0;
        try { applyCurvePairs(); } catch (eSel) { if (!pairs) throw new Error("Select at least 2 neighbouring keyframes on a property."); }
        if (!pairs) throw new Error("Select at least 2 neighbouring keyframes on a property.");
        return "Curve applied to " + pairs + " keyframe pair(s).";
        function applyCurvePairs() { eachSelectedProperty(comp, function (p) {
            var ks = p.selectedKeys;
            if (!ks || ks.length < 2) return false;
            var sel = {}; for (var i = 0; i < ks.length; i++) sel[ks[i]] = true;
            for (var j = 0; j < ks.length; j++) {
                var a = ks[j], b = a + 1;
                if (!sel[b]) continue;
                var dt = p.keyTime(b) - p.keyTime(a); if (dt <= 0) continue;
                var va = p.keyValue(a), vb = p.keyValue(b), deltas = [];
                if (p.isSpatial) {
                    var d2 = 0; for (var d = 0; d < va.length; d++) d2 += (vb[d] - va[d]) * (vb[d] - va[d]);
                    deltas = [Math.sqrt(d2)];
                } else if (va instanceof Array) { for (var e = 0; e < va.length; e++) deltas.push(vb[e] - va[e]); }
                else if (typeof va === "number") deltas = [vb - va];
                else continue;
                try { p.setInterpolationTypeAtKey(a, p.keyInInterpolationType(a), KeyframeInterpolationType.BEZIER); p.setInterpolationTypeAtKey(b, KeyframeInterpolationType.BEZIER, p.keyOutInterpolationType(b)); } catch (e0) { }
                var outE = [], inE = [];
                for (var k = 0; k < deltas.length; k++) {
                    var avg = deltas[k] / dt;
                    outE.push(new KeyframeEase((y1 / x1) * avg, Math.max(0.1, Math.min(100, x1 * 100))));
                    inE.push(new KeyframeEase(((1 - y2) / (1 - x2)) * avg, Math.max(0.1, Math.min(100, (1 - x2) * 100))));
                }
                try {
                    p.setTemporalEaseAtKey(a, p.keyInTemporalEase(a), outE);
                    p.setTemporalEaseAtKey(b, inE, p.keyOutTemporalEase(b));
                    pairs++;
                } catch (e1) { }
            }
        }); }
    };

    /* ---------- GLASS LENS: liquid glass pill sliding over the selected text, magnifying it ---------- */
    T.glassLens = function (o) {
        var comp = activeComp(), target = firstSelected(comp), t = comp.time;
        var cx = comp.width / 2, cy = comp.height / 2, tw = comp.width * 0.5, th = 160;
        if (target) { try { var r = target.sourceRectAtTime(t, false), s = tr(target, "ADBE Scale").value, c = toCompPoint(target, [r.left + r.width / 2, r.top + r.height / 2]); cx = c[0]; cy = c[1]; tw = r.width * s[0] / 100; th = r.height * s[1] / 100; } catch (e) { } }
        var h = Math.max(60, th * num(o.size, 1.35)), w = h * num(o.ratio, 2.3);
        buildGlass({ width: w, height: h, radius: h / 2, blur: num(o.blur, 1.5), refraction: num(o.refraction, 28), tint: "#ffffff", tintOpacity: 6, rim: 90, shadow: 18 }, "Glass Lens");
        var G = lastGlass;
        var bz = fx(G.adj, "ADBE Bulge", "Magnify");
        var C = 'var c=thisComp.layer("' + q(G.name) + '");';
        setP(bz, ["Horizontal Radius", "ADBE Bulge-0001", 1], null, C + 'c.effect("Width")("Slider")/2;');
        setP(bz, ["Vertical Radius", "ADBE Bulge-0002", 2], null, C + 'c.effect("Height")("Slider")/2;');
        setP(bz, ["Bulge Center", "ADBE Bulge-0003", 3], null, C + 'c.toComp(c.anchorPoint);');
        setP(bz, ["Bulge Height", "ADBE Bulge-0004", 4], num(o.magnify, 1.1));
        try { G.adj.property("ADBE Effect Parade").property(G.adj.property("ADBE Effect Parade").numProperties).moveTo(1); } catch (e2) { }
        var p = tr(G.ctrl, "ADBE Position"), d = num(o.duration, 2.2), mode = o.path || "across";
        if (mode === "settle") keys(p, [[t, [cx - tw / 2 - w * 0.8, cy], 30, 30], [t + d, [cx, cy], 92, 30]]);
        else keys(p, [[t, [cx - tw / 2 - w * 0.7, cy], 30, 60], [t + d, [cx + tw / 2 + w * 0.7, cy], 60, 30]]);
        selectOnly(comp, G.ctrl);
        return "Glass lens created and animated across the text.";
    };

    /* ---------- GLOW BOX (animated light running around a box that auto-fits the selection) ---------- */
    T.glowBox = function (o) {
        var comp = activeComp(), target = firstSelected(comp), pad = num(o.padding, 40), t = comp.time;
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Glow Box");
        var cA = hex(o.colorA, [1, 0.72, 0.2]), cB = hex(o.colorB, [1, 0.3, 0.15]);
        slider(l, "Padding", pad); slider(l, "Roundness", num(o.radius, 36)); slider(l, "Light Speed", num(o.speed, 0.35)); slider(l, "Reveal", 100);
        var sizeE, posE;
        if (target) {
            sizeE = boundsExpr(layerRef(target)) + 'var p=effect("Padding")("Slider"); var k=effect("Reveal")("Slider")/100; [Math.max(H+p*2,(W+p*2)*k), H+p*2];';
            posE = boundsExpr(layerRef(target)) + 'c;';
            l.moveAfter(target);
        } else {
            sizeE = 'var k=effect("Reveal")("Slider")/100; [Math.max(200,' + (comp.width * 0.6) + '*k), 200];';
            posE = null;
        }
        var groups = [["Base", cA, num(o.width, 2), 40, false], ["Light", cB, num(o.width, 2) * 1.6, 100, true]];
        for (var i = 0; i < groups.length; i++) {
            var g = shapeGroup(l, groups[i][0]);
            var rc = grpAdd(g, "ADBE Vector Shape - Rect");
            rc.property("ADBE Vector Rect Size").expression = sizeE;
            rc.property("ADBE Vector Rect Roundness").expression = 'effect("Roundness")("Slider");';
            g = l.property("ADBE Root Vectors Group").property(i + 1);
            if (groups[i][4]) {
                var tm = addTrim(g);
                tm.property("ADBE Vector Trim Start").setValue(0);
                tm.property("ADBE Vector Trim End").setValue(num(o.length, 28));
                tm.property("ADBE Vector Trim Offset").expression = 'time*effect("Light Speed")("Slider")*360;';
                g = l.property("ADBE Root Vectors Group").property(i + 1);
            }
            addStroke(g, groups[i][1], groups[i][2], groups[i][3]);
        }
        if (posE) tr(l, "ADBE Position").expression = posE; else tr(l, "ADBE Position").setValue(centerOf(comp));
        var rp = fx(l, "ADBE Ramp", "Gradient");
        setP(rp, ["Start Color", "ADBE Ramp-0002", 2], cA.concat([1]));
        setP(rp, ["End Color", "ADBE Ramp-0004", 4], cB.concat([1]));
        setP(rp, ["Start of Ramp", "ADBE Ramp-0001", 1], null, 'fromCompToSurface(transform.position - [thisComp.width*0.4, 0]);');
        setP(rp, ["End of Ramp", "ADBE Ramp-0003", 3], null, 'fromCompToSurface(transform.position + [thisComp.width*0.4, 0]);');
        var g1 = fx(l, "ADBE Glo2", "Glow Tight"); setP(g1, ["Glow Threshold", 2], 20); setP(g1, ["Glow Radius", 3], 12); setP(g1, ["Glow Intensity", 4], 1.2);
        var g2 = fx(l, "ADBE Glo2", "Glow Wide"); setP(g2, ["Glow Threshold", 2], 20); setP(g2, ["Glow Radius", 3], 60); setP(g2, ["Glow Intensity", 4], 0.8);
        if (bool(o.animate, true)) {
            var rv = l.property("ADBE Effect Parade").property("Reveal").property(1);
            keys(rv, [[t, 0, 30, 30], [t + num(o.duration, 0.9), 100, 90, 30]]);
            var op = tr(l, "ADBE Opacity"); keys(op, [[t, 0, 30, 30], [t + 0.25, 100, 60, 30]]);
        }
        selectOnly(comp, l);
        return "Glow outline created" + (target ? " around \"" + target.name + "\" (it auto-fits)." : ".");
    };

    /* ---------- TEXT PILL / CHIP (auto-sizing rounded box behind text) ---------- */
    T.textPill = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), t = comp.time;
        for (var i = 0; i < ls.length; i++) {
            var target = ls[i], ref = layerRef(target);
            var l = comp.layers.addShape(); l.name = target.name + " · pill";
            slider(l, "Padding X", num(o.padX, 34)); slider(l, "Padding Y", num(o.padY, 18)); slider(l, "Reveal", 100);
            var g = shapeGroup(l, "Pill");
            var rc = grpAdd(g, "ADBE Vector Shape - Rect");
            rc.property("ADBE Vector Rect Size").expression = boundsExpr(ref) + 'var k=effect("Reveal")("Slider")/100; var h=H+effect("Padding Y")("Slider")*2; [Math.max(h,(W+effect("Padding X")("Slider")*2)*k), h];';
            rc.property("ADBE Vector Rect Roundness").expression = 'content("Pill").content(1).size[1]/2;';
            g = l.property("ADBE Root Vectors Group").property(1);
            var style = o.style || "outline";
            var pc = hex(o.color, [1, 1, 1]);
            if (style !== "outline") addFill(l.property("ADBE Root Vectors Group").property(1), style === "light" ? pc : hex(o.fillColor, [0.08, 0.08, 0.1]), style === "light" ? 100 : 85);
            addStroke(l.property("ADBE Root Vectors Group").property(1), style === "light" ? [0.8, 0.8, 0.82] : pc, num(o.stroke, 2), style === "outline" ? 90 : 25);
            tr(l, "ADBE Position").expression = boundsExpr(ref) + 'c;';
            l.moveAfter(target);
            l.inPoint = target.inPoint; l.outPoint = target.outPoint;
            if (bool(o.animate, true)) {
                var rv = l.property("ADBE Effect Parade").property("Reveal").property(1);
                keys(rv, [[t, 0, 30, 30], [t + num(o.duration, 0.8), 100, 92, 30]]);
                keys(tr(l, "ADBE Opacity"), [[t, 0, 30, 30], [t + 0.2, 100, 60, 30]]);
            }
            if (bool(o.glass, false)) glassSurface(comp, l, { edge: 6, shadow: 20, rim: 40 });
        }
        restoreSelection(comp, ls);
        return "Pill added behind " + ls.length + " layer(s). It resizes with the text.";
    };

    /* ---------- FOCUS BRACKETS [ ] ---------- */
    T.focusBrackets = function (o) {
        var comp = activeComp(), target = firstSelected(comp), t = comp.time;
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Focus Brackets");
        slider(l, "Padding", num(o.padding, 22)); slider(l, "Corner Length", num(o.length, 26)); slider(l, "Reveal", 100);
        var sz = target ? boundsExpr(layerRef(target)) : 'var W=400, H=120;';
        var corners = [["TL", -1, -1], ["TR", 1, -1], ["BR", 1, 1], ["BL", -1, 1]];
        for (var i = 0; i < corners.length; i++) {
            var sx = corners[i][1], sy = corners[i][2], g = shapeGroup(l, corners[i][0]);
            var p = addPath(g, pathShape([[0, -sy * 26], [0, 0], [-sx * 26, 0]], false));
            p.property("ADBE Vector Shape").expression =
                'var L=effect("Corner Length")("Slider"); createPath([[0,' + (-sy) + '*L],[0,0],[' + (-sx) + '*L,0]],[],[],false);';
            g = l.property("ADBE Root Vectors Group").property(i + 1);
            addStroke(g, hex(o.color, [1, 1, 1]), num(o.width, 3), 100);
            g = l.property("ADBE Root Vectors Group").property(i + 1);
            g.property("ADBE Vector Transform Group").property("ADBE Vector Position").expression =
                sz + 'var k=1+(1-effect("Reveal")("Slider")/100)*0.35; var p=effect("Padding")("Slider");' +
                '[' + sx + '*(W/2+p)*k, ' + sy + '*(H/2+p)*k];';
        }
        if (target) { tr(l, "ADBE Position").expression = boundsExpr(layerRef(target)) + 'c;'; l.moveBefore(target); }
        else tr(l, "ADBE Position").setValue(centerOf(comp));
        if (bool(o.animate, true)) {
            keys(l.property("ADBE Effect Parade").property("Reveal").property(1), [[t, 0, 30, 30], [t + num(o.duration, 0.6), 100, 92, 30]]);
            keys(tr(l, "ADBE Opacity"), [[t, 0, 30, 30], [t + 0.25, 100, 60, 30]]);
        }
        selectOnly(comp, l);
        return "Focus brackets added" + (target ? " around \"" + target.name + "\"." : ".");
    };

    /* ---------- LIGHT TRAIL (neon wave that draws across the frame) ---------- */
    T.lightTrail = function (o) {
        var comp = activeComp(), t = comp.time, W = comp.width * 1.1, A = comp.height * num(o.amplitude, 0.12), n = 8;
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Light Trail");
        var verts = [], ins = [], outs = [], step = W / n;
        for (var i = 0; i <= n; i++) {
            var x = -W / 2 + i * step, y = Math.sin(i / n * Math.PI * num(o.waves, 1.5) * 2) * A * (i % 2 ? 1 : 0.6);
            verts.push([x, y]); ins.push([-step * 0.45, 0]); outs.push([step * 0.45, 0]);
        }
        var g = shapeGroup(l, "Trail");
        addPath(g, pathShape(verts, false, ins, outs));
        var tm = addTrim(l.property("ADBE Root Vectors Group").property(1));
        var d = num(o.duration, 1.6);
        keys(tm.property("ADBE Vector Trim End"), [[t, 0, 30, 30], [t + d, 100, 80, 30]]);
        tm = l.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Filter - Trim");
        keys(tm.property("ADBE Vector Trim Start"), [[t + d * 0.35, 0, 30, 30], [t + d * 1.35, 100, 80, 30]]);
        var s = addStroke(l.property("ADBE Root Vectors Group").property(1), [1, 1, 1], num(o.width, 4), 100);
        try {
            var tp = findProp(s, ["ADBE Vector Taper", "Taper"], false);
            if (tp) { setIn(tp, ["ADBE Vector Taper Start Length", "Start Length"], 60); setIn(tp, ["ADBE Vector Taper End Length", "End Length"], 60); }
        } catch (e) { }
        tr(l, "ADBE Position").setValue([comp.width / 2, comp.height * num(o.height, 0.5)]);
        tr(l, "ADBE Rotate Z").setValue(num(o.angle, -6));
        var rp = fx(l, "ADBE Ramp", "Color");
        setP(rp, ["Start Color", 2], hex(o.colorA, [1, 0.25, 0.35]).concat([1]));
        setP(rp, ["End Color", 4], hex(o.colorB, [1, 0.6, 0.2]).concat([1]));
        setP(rp, ["Start of Ramp", 1], [0, comp.height / 2]);
        setP(rp, ["End of Ramp", 3], [comp.width, comp.height / 2]);
        var g1 = fx(l, "ADBE Glo2", "Glow"); setP(g1, ["Glow Threshold", 2], 10); setP(g1, ["Glow Radius", 3], 25); setP(g1, ["Glow Intensity", 4], 1.5);
        var g2 = fx(l, "ADBE Glo2", "Glow Wide"); setP(g2, ["Glow Threshold", 2], 10); setP(g2, ["Glow Radius", 3], 120); setP(g2, ["Glow Intensity", 4], 0.8);
        l.blendingMode = BlendingMode.ADD; l.motionBlur = true;
        selectOnly(comp, l);
        return "Light trail created.";
    };

    /* ---------- CALLOUT (dot + line + label, 3D-promo style) ---------- */
    T.callout = function (o) {
        var comp = activeComp(), target = firstSelected(comp), t = comp.time;
        var P = target ? layerCenter(comp, target) : centerOf(comp);
        var dir = o.direction === "left" ? -1 : 1, up = o.direction2 === "down" ? 1 : -1;
        var L1 = num(o.diagonal, 120), L2 = num(o.length, 240);
        var ctrl = comp.layers.addNull(); ctrl.name = uniqueName(comp, "Callout"); ctrl.label = 9;
        tr(ctrl, "ADBE Anchor Point").setValue([50, 50]); tr(ctrl, "ADBE Position").setValue(P);
        var l = comp.layers.addShape(); l.name = ctrl.name + " · line";
        var g = shapeGroup(l, "Line");
        var e = [dir * L1 * 0.7, up * L1 * 0.7], f = [e[0] + dir * L2, e[1]];
        addPath(g, pathShape([[0, 0], e, f], false));
        var tm = addTrim(l.property("ADBE Root Vectors Group").property(1));
        keys(tm.property("ADBE Vector Trim End"), [[t + 0.15, 0, 30, 30], [t + 0.85, 100, 90, 30]]);
        addStroke(l.property("ADBE Root Vectors Group").property(1), hex(o.color, [1, 1, 1]), num(o.width, 2), 100);
        var gd = shapeGroup(l, "Dot");
        var el = grpAdd(gd, "ADBE Vector Shape - Ellipse"); el.property("ADBE Vector Ellipse Size").setValue([12, 12]);
        addFill(l.property("ADBE Root Vectors Group").property(2), hex(o.color, [1, 1, 1]), 100);
        var ds = l.property("ADBE Root Vectors Group").property(2).property("ADBE Vector Transform Group").property("ADBE Vector Scale");
        keys(ds, [[t, [0, 0], 30, 50], [t + 0.2, [140, 140], 60, 60], [t + 0.35, [100, 100], 70, 30]]);
        tr(l, "ADBE Position").setValue(P); l.parent = ctrl;
        var g1 = fx(l, "ADBE Glo2", "Glow"); setP(g1, ["Glow Radius", 3], 14); setP(g1, ["Glow Intensity", 4], 0.8);
        var tx = comp.layers.addText(o.text || "AUTO CAPTIONS"); tx.name = ctrl.name + " · label";
        var td = tx.property("ADBE Text Properties").property("ADBE Text Document"), doc = td.value;
        doc.fontSize = num(o.size, 34); doc.applyFill = true; doc.fillColor = hex(o.color, [1, 1, 1]);
        doc.justification = dir > 0 ? ParagraphJustification.LEFT_JUSTIFY : ParagraphJustification.RIGHT_JUSTIFY;
        try { doc.tracking = 120; doc.fauxBold = true; } catch (e2) { }
        td.setValue(doc);
        tr(tx, "ADBE Position").setValue([P[0] + e[0] + dir * 10, P[1] + e[1] - 14]);
        tx.parent = ctrl;
        comp.time = t + 0.55;
        addTextAnimator(comp, tx, TEXT_PRESETS.appleSlide, { based: "chars", stagger: 0.02, duration: 0.6 });
        comp.time = t;
        var all = [ctrl, l, tx]; for (var i = 0; i < all.length; i++) startOfComp(all[i], comp);
        selectOnly(comp, ctrl);
        return "Callout created. Move the \"" + ctrl.name + "\" null to reposition.";
    };

    /* ---------- CURSOR CLICK ---------- */
    T.cursorClick = function (o) {
        var comp = activeComp(), target = firstSelected(comp), t = comp.time, d = num(o.duration, 0.8);
        var P = target ? layerCenter(comp, target) : centerOf(comp);
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Cursor");
        var g = shapeGroup(l, "Arrow");
        var arrow = [[0, 0], [0, 34], [8, 26], [14, 40], [20, 37], [14, 24], [25, 24]];
        addPath(g, pathShape(arrow, true));
        addFill(l.property("ADBE Root Vectors Group").property(1), hex(o.color, [1, 1, 1]), 100);
        addStroke(l.property("ADBE Root Vectors Group").property(1), [0, 0, 0], 2, 100);
        var sc = num(o.scale, 140); tr(l, "ADBE Scale").setValue([sc, sc]);
        var ds = fx(l, "ADBE Drop Shadow", "Shadow"); setP(ds, ["Opacity", 2], 90); setP(ds, ["Distance", 4], 4); setP(ds, ["Softness", 5], 12);
        var from = [P[0] + comp.width * 0.22, P[1] + comp.height * 0.25];
        keys(tr(l, "ADBE Position"), [[t, from, 30, 30], [t + d, P, 88, 30]]);
        var c = t + d + 0.08;
        keys(tr(l, "ADBE Scale"), [[c, [sc, sc], 60, 60], [c + 0.08, [sc * 0.82, sc * 0.82], 60, 60], [c + 0.22, [sc, sc], 70, 30]]);
        keys(tr(l, "ADBE Opacity"), [[t, 0, 30, 30], [t + 0.15, 100, 60, 30]]);
        // ripple
        var r = comp.layers.addShape(); r.name = l.name + " · ripple";
        var gr = shapeGroup(r, "Ring");
        grpAdd(gr, "ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([60, 60]);
        addStroke(r.property("ADBE Root Vectors Group").property(1), hex(o.color, [1, 1, 1]), 3, 100);
        tr(r, "ADBE Position").setValue(P);
        keys(tr(r, "ADBE Scale"), [[c, [10, 10], 30, 30], [c + 0.5, [180, 180], 90, 30]]);
        keys(tr(r, "ADBE Opacity"), [[c, 0, 30, 30], [c + 0.05, 100, 50, 50], [c + 0.5, 0, 80, 30]]);
        r.moveAfter(l);
        if (target && bool(o.press, true)) {
            var ts = tr(target, "ADBE Scale"), v = ts.valueAtTime(c, false);
            keys(ts, [[c, v, 60, 60], [c + 0.1, scaleTo(v, 0.95), 60, 60], [c + 0.3, v, 80, 30]]);
        }
        selectOnly(comp, l);
        return "Cursor moves to " + (target ? "\"" + target.name + "\"" : "the centre") + " and clicks.";
    };

    /* ---------- ACCENT WORDS (colour some words) ---------- */
    T.accentWords = function (o) {
        var comp = activeComp(), ls = textLayersOf(comp);
        for (var i = 0; i < ls.length; i++) {
            var L = ls[i], txt = String(L.property("ADBE Text Properties").property("ADBE Text Document").value.text);
            var words = txt.replace(/^\s+|\s+$/g, "").split(/\s+/), n = words.length;
            var first = num(o.first, 0), count = Math.max(1, num(o.count, 1));
            if (first <= 0) first = Math.max(1, n - count + 1);
            var anims = L.property("ADBE Text Properties").property("ADBE Text Animators");
            var an = anims.addProperty("ADBE Text Animator"); an.name = "Accent";
            anims.property(anims.numProperties).property("ADBE Text Animator Properties").addProperty("ADBE Text Fill Color").setValue(hex(o.color, [1, 0.25, 0.3]));
            var A = anims.property(anims.numProperties);
            A.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
            var S = A.property("ADBE Text Selectors").property(1);
            var adv = S.property("ADBE Text Range Advanced");
            setIn(adv, ["ADBE Text Range Units", "Units"], 2);
            setIn(adv, ["ADBE Text Range Type2", "Based On"], 3);
            setIn(S, ["ADBE Text Index Start", "Start"], first - 1);
            setIn(S, ["ADBE Text Index End", "End"], first - 1 + count);
        }
        return "Accent colour added. Change it in the \"Accent\" animator.";
    };

    /* ---------- 3D: float tilt, camera rig ---------- */
    T.float3D = function (o) {
        var comp = activeComp(), ls = selectedLayers(comp, true), t = comp.time, d = num(o.duration, 1.4);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i]; l.threeDLayer = true;
            var rx = tr(l, "ADBE Rotate X"), ry = tr(l, "ADBE Rotate Y");
            var tx = num(o.tiltX, 12), ty = num(o.tiltY, -22);
            keys(ry, [[t, ty * 2.2, 30, 30], [t + d, ty, 90, 30]]);
            keys(rx, [[t, tx * 2, 30, 30], [t + d, tx, 90, 30]]);
            keys(tr(l, "ADBE Opacity"), [[t, 0, 30, 30], [t + d * 0.4, 100, 60, 30]]);
            if (bool(o.drifting, true)) {
                rx.expression = 'value + Math.sin(time*1.1)*' + num(o.drift, 3) + ';';
                ry.expression = 'value + Math.sin(time*0.8+1)*' + num(o.drift, 3) * 1.5 + ';';
                tr(l, "ADBE Position").expression = 'value + [0, Math.sin(time*1.3)*' + num(o.drift, 3) * 4 + ', 0];';
            }
        }
        return "3D float/tilt added to " + ls.length + " layer(s).";
    };

    T.cameraRig = function (o) {
        var comp = activeComp(), t = comp.time, d = num(o.duration, 4), style = o.style || "push";
        var ls = selectedLayers(comp, false); for (var i = 0; i < ls.length; i++) { try { ls[i].threeDLayer = true; } catch (e) { } }
        var nl = comp.layers.addNull(); nl.name = uniqueName(comp, "Camera CTRL"); nl.threeDLayer = true; nl.label = 2;
        tr(nl, "ADBE Anchor Point").setValue([50, 50, 0]); tr(nl, "ADBE Position").setValue([comp.width / 2, comp.height / 2, 0]);
        var cam = comp.layers.addCamera(nl.name.replace("CTRL", "Camera"), [comp.width / 2, comp.height / 2]);
        cam.parent = nl;
        try { var co = cam.property("ADBE Camera Options Group"); setIn(co, ["ADBE Camera Depth of Field", "Depth of Field"], bool(o.dof, false) ? 1 : 0); } catch (e2) { }
        var pos = tr(nl, "ADBE Position"), ry = tr(nl, "ADBE Rotate Y"), rz = tr(nl, "ADBE Rotate Z"), P0 = pos.value;
        var amt = num(o.amount, 1);
        if (style === "push") keys(pos, [[t, P0, 30, 30], [t + d, [P0[0], P0[1], P0[2] + 350 * amt], 80, 40]]);
        else if (style === "pull") keys(pos, [[t, [P0[0], P0[1], P0[2] + 350 * amt], 40, 80], [t + d, P0, 85, 30]]);
        else if (style === "orbit") { keys(ry, [[t, -18 * amt, 30, 30], [t + d, 18 * amt, 70, 30]]); keys(pos, [[t, P0, 30, 30], [t + d, [P0[0], P0[1], P0[2] + 150 * amt], 70, 30]]); }
        else if (style === "dutch") { keys(rz, [[t, -8 * amt, 30, 30], [t + d, 0, 90, 30]]); keys(pos, [[t, [P0[0], P0[1], P0[2] + 250 * amt], 30, 30], [t + d, P0, 90, 30]]); }
        if (bool(o.handheld, true)) {
            var h = tr(nl, "ADBE Orientation");
            h.expression = 'seedRandom(3,true); value + wiggle(0.6, ' + num(o.shake, 1.2) + ') - value;';
        }
        startOfComp(nl, comp); startOfComp(cam, comp);
        selectOnly(comp, nl);
        return "Camera rig added (" + style + "). Animate or tweak \"" + nl.name + "\".";
    };

    /* ---------- GLOW BACKGROUNDS ---------- */
    var BG = {
        ember: { base: [0.02, 0.01, 0.01], glows: [["#ff5a00", 0.5, 1.15, 0.75], ["#ff2a10", 0.15, 1.05, 0.45]] },
        neon: { base: [0.01, 0.02, 0.0], glows: [["#7dff1a", 0.5, -0.15, 0.8], ["#2f7a00", 0.5, 1.1, 0.6]] },
        ocean: { base: [0.0, 0.0, 0.04], glows: [["#2d2bff", 0.35, 0.25, 0.75], ["#00a6ff", 0.75, 0.85, 0.65], ["#7a2bff", 0.9, 0.1, 0.5]] },
        studioLight: { base: [0.78, 0.78, 0.8], glows: [["#ffffff", 0.5, 0.45, 0.85]], normal: true },
        studioDark: { base: [0, 0, 0], glows: [["#2a2a2e", 0.5, 0.45, 0.8]] },
        sunset: { base: [0.03, 0.0, 0.03], glows: [["#ff3d7f", 0.2, 0.9, 0.7], ["#ffb13d", 0.8, 1.0, 0.6], ["#6a2bff", 0.5, -0.1, 0.6]] }
    };
    T.glowBg = function (o) {
        var comp = activeComp(), st = BG[o.style] || BG.ember, made = [];
        var base = comp.layers.addSolid(st.base, uniqueName(comp, "BG " + (o.style || "ember")), comp.width, comp.height, comp.pixelAspect, comp.duration);
        made.push(base);
        for (var i = 0; i < st.glows.length; i++) {
            var g = st.glows[i];
            var l = comp.layers.addSolid([0, 0, 0], base.name + " · glow " + (i + 1), comp.width, comp.height, comp.pixelAspect, comp.duration);
            var rp = fx(l, "ADBE Ramp", "Glow");
            var cx = comp.width * g[1], cy = comp.height * g[2], rad = Math.max(comp.width, comp.height) * g[3];
            setP(rp, ["Start of Ramp", 1], [cx, cy], 'value + wiggle(0.15, thisComp.width*0.04) - value;');
            var gc = bool(o.custom, false) ? [o.colorA, o.colorB, o.colorC][i % 3] : g[0];
            setP(rp, ["Start Color", 2], hex(gc, hex(g[0])).concat([1]));
            setP(rp, ["End of Ramp", 3], [cx + rad, cy], 'effect("Glow")(1) + [' + rad + ', 0];');
            setP(rp, ["End Color", 4], st.normal ? st.base.concat([1]) : [0, 0, 0, 1]);
            setP(rp, ["Ramp Shape", 5], 2);
            setP(rp, ["Ramp Scatter", 6], 20);
            l.blendingMode = st.normal ? BlendingMode.NORMAL : BlendingMode.SCREEN;
            if (st.normal) tr(l, "ADBE Opacity").setValue(100);
            made.push(l);
        }
        if (bool(o.grain, true)) {
            var n = comp.layers.addSolid([0.5, 0.5, 0.5], base.name + " · texture", comp.width, comp.height, comp.pixelAspect, comp.duration);
            var fn = fx(n, "ADBE Fractal Noise", "Texture");
            setP(fn, ["Evolution", "ADBE Fractal Noise-0023"], null, 'time*40;');
            setP(fn, ["Contrast", "ADBE Fractal Noise-0004"], 60);
            n.blendingMode = BlendingMode.OVERLAY;
            tr(n, "ADBE Opacity").setValue(8);
            made.push(n);
        }
        for (var j = made.length - 1; j >= 0; j--) { made[j].moveToEnd(); made[j].label = 5; }
        if (bool(o.precomp, true)) {
            var idx = []; for (var k = 0; k < made.length; k++) idx.push(made[k].index);
            var pc = comp.layers.precompose(idx, base.name, true);
            comp.layer(base.name).moveToEnd();
        }
        return "Background \"" + (o.style || "ember") + "\" added (slowly drifting).";
    };


    /* ==========================================================
       V6 — COLOUR TOOLS, DATA & SCREEN TOOLS
       ========================================================== */

    /* ---------- RECOLOR: any layer becomes one solid colour (keeps its shape/alpha) ---------- */
    T.recolor = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true));
        for (var i = 0; i < ls.length; i++) {
            var f = fx(ls[i], "ADBE Fill", "Recolor");
            setP(f, ["Color", "ADBE Fill-0002", 3], hex(o.color, [1, 0.43, 0.96]).concat([1]));
            setP(f, ["Opacity", "ADBE Fill-0005", 7], num(o.amount, 100) / 100);
        }
        restoreSelection(comp, ls);
        return "Recolored " + ls.length + " layer(s). Change it any time in the \"Recolor\" effect.";
    };

    /* ---------- GRADIENT FILL: 2-colour gradient across the layer's own bounds ---------- */
    T.gradientFill = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), dir = o.direction || "horizontal";
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i], r = l.sourceRectAtTime(comp.time, false);
            var x0 = r.left, y0 = r.top, x1 = r.left + r.width, y1 = r.top + r.height, cy = r.top + r.height / 2, cx = r.left + r.width / 2;
            var a = [x0, cy], b = [x1, cy];
            if (dir === "vertical") { a = [cx, y0]; b = [cx, y1]; }
            else if (dir === "diagonal") { a = [x0, y0]; b = [x1, y1]; }
            var g = fx(l, "ADBE Ramp", "Gradient Fill");
            setP(g, ["Start of Ramp", "ADBE Ramp-0001", 1], a);
            setP(g, ["Start Color", "ADBE Ramp-0002", 2], hex(o.colorA, [1, 0.43, 0.96]).concat([1]));
            setP(g, ["End of Ramp", "ADBE Ramp-0003", 3], b);
            setP(g, ["End Color", "ADBE Ramp-0004", 4], hex(o.colorB, [0.36, 0.88, 1]).concat([1]));
            setP(g, ["Ramp Scatter", "ADBE Ramp-0006", 6], 10);
            if (bool(o.animate, false)) {
                var sp = need(l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties), ["Start of Ramp", "ADBE Ramp-0001"], 1, "Ramp Start");
                var ep = need(l.property("ADBE Effect Parade").property(l.property("ADBE Effect Parade").numProperties), ["End of Ramp", "ADBE Ramp-0003"], 3, "Ramp End");
                var sw = 'var c=[' + cx + ',' + cy + '], a=time*' + num(o.speed, 40) + '*Math.PI/180, d=length(value-c);';
                sp.expression = sw + 'c-[Math.cos(a)*d, Math.sin(a)*d];';
                ep.expression = sw + 'c+[Math.cos(a)*d, Math.sin(a)*d];';
            }
        }
        restoreSelection(comp, ls);
        return "Gradient fill added to " + ls.length + " layer(s).";
    };

    /* ---------- DUOTONE: map shadows / mids / highlights to your colours ---------- */
    T.duotone = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, false)), target = [];
        for (var i = 0; i < ls.length; i++) target.push(ls[i]);
        if (!target.length) target.push(addSolid(comp, uniqueName(comp, "Duotone"), [1, 1, 1], true));
        for (var j = 0; j < target.length; j++) {
            var t = fx(target[j], "ADBE Tritone", "Duotone");
            setP(t, ["Highlights", "ADBE Tritone-0001", 1], hex(o.highlights, [1, 0.9, 0.97]).concat([1]));
            setP(t, ["Midtones", "ADBE Tritone-0002", 2], hex(o.midtones, [1, 0.43, 0.96]).concat([1]));
            setP(t, ["Shadows", "ADBE Tritone-0003", 3], hex(o.shadows, [0.1, 0.03, 0.2]).concat([1]));
            setP(t, ["Blend With Original", "ADBE Tritone-0004", 4], 100 - num(o.amount, 100));
        }
        return "Duotone added" + (ls.length ? " to " + target.length + " layer(s)." : " as an adjustment layer.");
    };

    /* ---------- NUMBER COUNTER: 0 -> 10,000 with prefix/suffix, fully editable ---------- */
    T.numberCounter = function (o) {
        var comp = activeComp(), t = comp.time, d = num(o.duration, 2);
        var l = comp.layers.addText("0");
        l.name = uniqueName(comp, "Counter");
        var sp = l.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value;
        td.fontSize = num(o.size, 160); td.applyFill = true; td.fillColor = hex(o.color, [1, 1, 1]);
        try { td.justification = ParagraphJustification.CENTER_JUSTIFY; } catch (e) { }
        try { td.fauxBold = true; } catch (e2) { }
        sp.setValue(td);
        var v = slider(l, "Value", num(o.from, 0));
        slider(l, "Decimals", num(o.decimals, 0));
        checkbox(l, "Thousands Separator", bool(o.commas, true));
        var val = l.property("ADBE Effect Parade").property("Value").property(1);
        keys(val, [[t, num(o.from, 0), 30, 30], [t + d, num(o.to, 10000), 92, 30]]);
        sp.expression = '// Exlo Counter\nvar v=effect("Value")("Slider"), dc=Math.max(0,Math.min(6,Math.round(effect("Decimals")("Slider"))));\n' +
            'var s=Math.abs(v).toFixed(dc).split("."), n=s[0];\n' +
            'if(effect("Thousands Separator")("Checkbox")==1) n=n.replace(/\\B(?=(\\d{3})+(?!\\d))/g, "' + q(o.separator || ",") + '");\n' +
            '(v<0?"-":"")+"' + q(o.prefix || "") + '"+n+(s.length>1?"."+s[1]:"")+"' + q(o.suffix || "") + '";';
        var r = l.sourceRectAtTime(t + d, false);
        tr(l, "ADBE Anchor Point").setValue([r.left + r.width / 2, r.top + r.height / 2]);
        tr(l, "ADBE Position").setValue(centerOf(comp));
        if (bool(o.pop, true)) {
            var sc = tr(l, "ADBE Scale");
            keys(sc, [[t + d, [100, 100], 40, 40], [t + d + 0.12, [108, 108], 60, 40], [t + d + 0.4, [100, 100], 60, 40]]);
        }
        selectOnly(comp, l);
        return "Counter added. Change the numbers on the \"Value\" keyframes.";
    };

    /* ---------- PROGRESS BAR ---------- */
    T.progressBar = function (o) {
        var comp = activeComp(), t = comp.time, w = num(o.width, 900), h = num(o.height, 22);
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Progress Bar");
        slider(l, "Progress", 0); slider(l, "Width", w); slider(l, "Height", h);
        var round = bool(o.rounded, true) ? 'effect("Height")("Slider")/2' : '0';
        var parts = [["Track", hex(o.trackColor, [1, 1, 1]), num(o.trackOpacity, 18), false], ["Fill", hex(o.color, [1, 0.43, 0.96]), 100, true]];
        for (var i = 0; i < parts.length; i++) {
            var g = shapeGroup(l, parts[i][0]);
            var rc = grpAdd(g, "ADBE Vector Shape - Rect");
            if (parts[i][3]) {
                rc.property("ADBE Vector Rect Size").expression = 'var W=effect("Width")("Slider"), H=effect("Height")("Slider"), k=Math.max(0,Math.min(100,effect("Progress")("Slider")))/100; [Math.max(H*(k>0?1:0), W*k), H];';
                rc.property("ADBE Vector Rect Position").expression = 'var W=effect("Width")("Slider"); [-W/2 + content("Fill").content(1).size[0]/2, 0];';
            } else {
                rc.property("ADBE Vector Rect Size").expression = '[effect("Width")("Slider"), effect("Height")("Slider")];';
            }
            rc.property("ADBE Vector Rect Roundness").expression = round + ';';
            addFill(l.property("ADBE Root Vectors Group").property(i + 1), parts[i][1], parts[i][2]);
        }
        tr(l, "ADBE Position").setValue([comp.width / 2, comp.height * num(o.y, 0.5)]);
        var pr = l.property("ADBE Effect Parade").property("Progress").property(1);
        keys(pr, [[t, 0, 30, 30], [t + num(o.duration, 2), num(o.to, 100), 88, 30]]);
        selectOnly(comp, l);
        return "Progress bar added. Retime it with the \"Progress\" keyframes.";
    };

    /* ---------- HIGHLIGHTER: marker swipe behind text ---------- */
    T.highlighter = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), t = comp.time, col = hex(o.color, [1, 0.88, 0.3]);
        for (var i = 0; i < ls.length; i++) {
            var target = ls[i], ref = layerRef(target);
            var l = comp.layers.addShape(); l.name = target.name + " · highlight";
            slider(l, "Height", num(o.height, 50)); slider(l, "Offset Y", num(o.offset, 20)); slider(l, "Padding", num(o.padding, 12)); slider(l, "Reveal", 100);
            var g = shapeGroup(l, "Highlight");
            var rc = grpAdd(g, "ADBE Vector Shape - Rect");
            var head = boundsExpr(ref) + 'var p=effect("Padding")("Slider"), k=Math.max(0,effect("Reveal")("Slider"))/100;';
            rc.property("ADBE Vector Rect Size").expression = head + '[Math.max(0.01,(W+p*2)*k), H*effect("Height")("Slider")/100];';
            rc.property("ADBE Vector Rect Position").expression = head + '[-(W+p*2)*(1-k)/2, H*effect("Offset Y")("Slider")/100];';
            rc.property("ADBE Vector Rect Roundness").setValue(num(o.radius, 6));
            addFill(l.property("ADBE Root Vectors Group").property(1), col, num(o.opacity, 100));
            tr(l, "ADBE Position").expression = boundsExpr(ref) + 'c;';
            l.moveAfter(target);
            l.inPoint = target.inPoint; l.outPoint = target.outPoint;
            if (o.blend === "multiply") l.blendingMode = BlendingMode.MULTIPLY;
            if (bool(o.animate, true)) {
                var rv = l.property("ADBE Effect Parade").property("Reveal").property(1);
                keys(rv, [[t, 0, 30, 30], [t + num(o.duration, 0.6), 100, 90, 30]]);
            }
        }
        restoreSelection(comp, ls);
        return "Highlight added behind " + ls.length + " layer(s).";
    };

    /* ---------- SMOOTH ZOOM: Screen-Studio style zoom on a point you can drag ---------- */
    T.smoothZoom = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), t = comp.time;
        var z = num(o.zoom, 160), din = num(o.inTime, 0.7), hold = num(o.hold, 1.5), dout = num(o.outTime, 0.7);
        for (var i = 0; i < ls.length; i++) {
            var l = ls[i], r = l.sourceRectAtTime(t, false);
            var zs = slider(l, "Zoom", 100);
            var fp = fx(l, "ADBE Point Control", "Zoom Focus");
            setP(fp, ["Point", 1], [r.left + r.width * num(o.focusX, 50) / 100, r.top + r.height * num(o.focusY, 50) / 100]);
            var zp = l.property("ADBE Effect Parade").property("Zoom").property(1);
            var list = [[t, 100, 30, 30], [t + din, z, 85, 30]];
            if (bool(o.back, true)) { list.push([t + din + hold, z, 30, 30]); list.push([t + din + hold + dout, 100, 85, 30]); }
            keys(zp, list);
            tr(l, "ADBE Scale").expression = '// Exlo Zoom\nvalue*effect("Zoom")("Slider")/100;';
            tr(l, "ADBE Position").expression = '// Exlo Zoom\nvar z=Math.max(0.01,effect("Zoom")("Slider")/100), f=effect("Zoom Focus")("Point"), a=transform.anchorPoint, sc=transform.scale;\n' +
                'var dx=(f[0]-a[0])*sc[0]/100/z*(1-z), dy=(f[1]-a[1])*sc[1]/100/z*(1-z);\n' +
                'value.length>2 ? [value[0]+dx, value[1]+dy, value[2]] : [value[0]+dx, value[1]+dy];';
            if (bool(o.blur, true)) { try { l.motionBlur = true; comp.motionBlur = true; } catch (e) { } }
        }
        restoreSelection(comp, ls);
        return "Smooth zoom added. Drag \"Zoom Focus\" in the comp to choose where it zooms.";
    };


    /* ==========================================================
       V8 — EDIT: short-form & long-form workflow tools
       ========================================================== */
    function mkText(comp, str, size, rgb, just, font) {
        var L = comp.layers.addText(str);
        var sp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value;
        td.fontSize = size; td.applyFill = true; td.fillColor = rgb; td.applyStroke = false;
        try { td.justification = just; } catch (e) { }
        if (font) { try { td.font = font; } catch (e2) { } }
        sp.setValue(td);
        return L;
    }
    function rigNull(comp, name) {
        var n = comp.layers.addNull(); n.name = uniqueName(comp, name);
        tr(n, "ADBE Position").setValue(tr(n, "ADBE Anchor Point").value); // parent space == comp space
        return n;
    }
    function ampKeys(comp, src) {
        selectOnly(comp, src);
        var before = comp.numLayers, id = 0;
        try { id = app.findMenuCommandId("Convert Audio to Keyframes"); } catch (e) { }
        if (!id) throw new Error("Couldn't find Animation > Keyframe Assistant > Convert Audio to Keyframes.");
        app.executeCommand(id);
        if (comp.numLayers === before) throw new Error("Audio conversion didn't run. Click the comp once and try again.");
        var amp = comp.layer(1), p = null;
        try { p = amp.property("ADBE Effect Parade").property("Both Channels").property(1); } catch (e2) { }
        if (!p) { try { p = amp.property("ADBE Effect Parade").property(3).property(1); } catch (e3) { } }
        if (!p || p.numKeys < 3) { try { amp.remove(); } catch (e4) { } throw new Error("No audio amplitude found."); }
        var vals = [], times = [], max = 0;
        for (var i = 1; i <= p.numKeys; i++) { var v = p.keyValue(i); vals.push(v); times.push(p.keyTime(i)); if (v > max) max = v; }
        amp.remove();
        return { vals: vals, times: times, max: max };
    }

    /* ---------- MAKE VERTICAL: 16:9 comp -> 9:16 / 4:5 / 1:1 with blurred fill ---------- */
    T.reframe = function (o) {
        var src = activeComp(), ratio = o.ratio || "9:16", w = 1080, h = 1920;
        if (ratio === "4:5") h = 1350; else if (ratio === "1:1") h = 1080;
        var nc = app.project.items.addComp(src.name + " " + ratio, w, h, 1, src.duration, src.frameRate);
        var fg = nc.layers.add(src); fg.name = src.name;
        var sFill = Math.max(w / src.width, h / src.height) * 100, sFit = Math.min(w / src.width, h / src.height) * 100;
        if ((o.fit || "fit") === "fill") {
            tr(fg, "ADBE Scale").setValue([sFill, sFill]);
        } else {
            var z = sFit * num(o.zoom, 100) / 100;
            tr(fg, "ADBE Scale").setValue([z, z]);
            if ((o.background || "blur") === "blur") {
                var bg = nc.layers.add(src); bg.name = "Background (blurred)"; bg.moveToEnd();
                tr(bg, "ADBE Scale").setValue([sFill * 1.08, sFill * 1.08]);
                var gb = fx(bg, "ADBE Gaussian Blur 2", "Background Blur");
                setP(gb, ["Blurriness", "ADBE Gaussian Blur 2-0001", 1], num(o.blur, 80));
                setP(gb, ["Repeat Edge Pixels", "ADBE Gaussian Blur 2-0003", 3], 1);
                var bc = fx(bg, "ADBE Brightness & Contrast 2", "Darken");
                setP(bc, ["Brightness", "ADBE Brightness & Contrast 2-0001", 1], -num(o.darken, 25));
                try { bg.audioEnabled = false; } catch (e) { }
            }
        }
        try { nc.openInViewer(); } catch (e2) { }
        return "Vertical " + ratio + " comp created and opened: \"" + nc.name + "\".";
    };

    /* ---------- SAFE ZONES: guide overlay for TikTok / Reels / Shorts UI (never renders) ---------- */
    var ZONES = {
        tiktok: [[0, 0, 1, 0.075], [0.865, 0.36, 0.135, 0.44], [0, 0.8, 1, 0.2]],
        reels: [[0, 0, 1, 0.09], [0.855, 0.45, 0.145, 0.38], [0, 0.78, 1, 0.22]],
        shorts: [[0, 0, 1, 0.08], [0.84, 0.42, 0.16, 0.42], [0, 0.81, 1, 0.19]]
    };
    T.safeZones = function (o) {
        var comp = activeComp(), plat = o.platform || "tiktok", Z = ZONES[plat] || ZONES.tiktok, W = comp.width, H = comp.height;
        var l = comp.layers.addShape(); l.name = uniqueName(comp, "Safe Zones · " + plat);
        tr(l, "ADBE Position").setValue([0, 0]);
        for (var i = 0; i < Z.length; i++) {
            var z = Z[i], g = shapeGroup(l, "Zone " + (i + 1));
            var rc = grpAdd(g, "ADBE Vector Shape - Rect");
            rc.property("ADBE Vector Rect Size").setValue([z[2] * W, z[3] * H]);
            rc.property("ADBE Vector Rect Position").setValue([(z[0] + z[2] / 2) * W, (z[1] + z[3] / 2) * H]);
            g = l.property("ADBE Root Vectors Group").property(i + 1);
            addFill(g, hex(o.color, [1, 0.25, 0.3]), num(o.opacity, 28));
            g = l.property("ADBE Root Vectors Group").property(i + 1);
            addStroke(g, hex(o.color, [1, 0.25, 0.3]), 3, 80);
        }
        try { l.guideLayer = true; } catch (e) { }
        l.label = 1;
        return "Safe zones for " + plat + " added as a guide layer (it never shows up in renders).";
    };

    /* ---------- PUNCH-IN ZOOMS: talking-head jump zooms on cuts / markers ---------- */
    T.punchIn = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), z = num(o.zoom, 115), times = [], t = comp.time, f = comp.frameDuration;
        if ((o.mode || "markers") === "markers") {
            var mk = comp.markerProperty;
            for (var m = 1; m <= mk.numKeys; m++) times.push(mk.keyTime(m));
            if (!times.length) throw new Error("No comp markers yet. Add markers on your cuts (M key) or run Beat Markers, then try again.");
        } else {
            times = [t, t + num(o.hold, 1.5)];
        }
        var smooth = o.style === "smooth", ramp = num(o.ramp, 0.25);
        for (var i = 0; i < ls.length; i++) {
            var sc = tr(ls[i], "ADBE Scale"), base = sc.numKeys ? sc.valueAtTime(times[0], true) : sc.value;
            var list = [[Math.max(0, times[0] - f), base, 33, 33, "hold"]];
            for (var k = 0; k < times.length; k++) {
                var tk = times[k];
                if (tk < ls[i].inPoint || tk > ls[i].outPoint) continue;
                var v = (k % 2 === 0) ? [base[0] * z / 100, base[1] * z / 100].concat(base.length > 2 ? [base[2]] : []) : base;
                if (smooth) { list.push([tk, (k % 2 === 0) ? base : list[list.length - 1][1], 30, 30]); list.push([tk + ramp, v, 85, 30]); }
                else list.push([tk, v, 33, 33, "hold"]);
            }
            keys(sc, list);
        }
        restoreSelection(comp, ls);
        return "Punch-in zooms added on " + times.length + " cut(s).";
    };

    /* ---------- REMOVE SILENCES: cut out the quiet parts of a voice clip and close the gaps ---------- */
    T.removeSilences = function (o) {
        var comp = activeComp(), src = firstSelected(comp);
        if (!src || !src.hasAudio) throw new Error("Select one clip with audio (your voice / talking-head clip).");
        var a = ampKeys(comp, src), thr = a.max * num(o.threshold, 10) / 100, minGap = num(o.minSilence, 0.4), pad = num(o.padding, 0.08);
        var segs = [], loud = false, s0 = 0, last = 0;
        for (var i = 0; i < a.vals.length; i++) {
            if (a.vals[i] >= thr) { if (!loud) { s0 = a.times[i]; loud = true; } last = a.times[i]; }
            else if (loud && a.times[i] - last >= minGap) { segs.push([s0, last]); loud = false; }
        }
        if (loud) segs.push([s0, last]);
        var keep = [];
        for (var j = 0; j < segs.length; j++) {
            var x0 = Math.max(src.inPoint, segs[j][0] - pad), x1 = Math.min(src.outPoint, segs[j][1] + pad + comp.frameDuration);
            if (keep.length && x0 <= keep[keep.length - 1][1]) keep[keep.length - 1][1] = Math.max(keep[keep.length - 1][1], x1);
            else if (x1 > x0) keep.push([x0, x1]);
        }
        if (!keep.length) throw new Error("No speech found. Lower the Threshold and try again.");
        var before = src.outPoint - src.inPoint, origIn = src.inPoint, origOut = src.outPoint, base = src.name, pieces = [src];
        for (var d = 1; d < keep.length; d++) pieces.push(src.duplicate());
        for (var k = 0; k < keep.length; k++) { pieces[k].inPoint = keep[k][0]; pieces[k].outPoint = keep[k][1]; pieces[k].name = base + " · " + (k + 1); }
        var kept = 0;
        if (bool(o.ripple, true)) {
            var cursor = origIn;
            for (var r = 0; r < pieces.length; r++) {
                var gap = pieces[r].inPoint - cursor;
                if (gap !== 0) pieces[r].startTime -= gap;
                cursor = pieces[r].outPoint;
            }
        }
        for (var q2 = 0; q2 < keep.length; q2++) kept += keep[q2][1] - keep[q2][0];
        restoreSelection(comp, pieces);
        var cuts = keep.length - 1 + (keep[0][0] > origIn + 0.001 ? 1 : 0) + (keep[keep.length - 1][1] < origOut - 0.001 ? 1 : 0);
        return "Removed " + cuts + " silence(s), " + Math.max(0, before - kept).toFixed(1) + "s shorter.";
    };

    /* ---------- LOWER THIRD: name + role, accent bar, in & out ---------- */
    T.lowerThird = function (o) {
        var comp = activeComp(), t = comp.time, W = comp.width, H = comp.height, k = num(o.size, 100) / 100;
        var fs = Math.round(Math.min(W, H) * 0.045 * k), mx = W * num(o.x, 6) / 100, y = H * num(o.y, 82) / 100, bw = Math.max(3, Math.round(fs * 0.12));
        var rig = rigNull(comp, "Lower Third");
        var bar = comp.layers.addShape(); bar.name = rig.name + " · bar";
        var g = shapeGroup(bar, "Bar"), rc = grpAdd(g, "ADBE Vector Shape - Rect");
        rc.property("ADBE Vector Rect Size").setValue([bw, fs * 1.7]);
        rc.property("ADBE Vector Rect Position").setValue([0, fs * 0.05]);
        addFill(bar.property("ADBE Root Vectors Group").property(1), hex(o.accent, [1, 0.43, 0.96]), 100);
        tr(bar, "ADBE Position").setValue([mx, y]);
        var nm = mkText(comp, o.name || "Alex Morgan", fs, hex(o.textColor, [1, 1, 1]), ParagraphJustification.LEFT_JUSTIFY, o.font);
        var rl = mkText(comp, o.role || "Motion Designer", Math.round(fs * 0.6), hex(o.roleColor, [0.78, 0.78, 0.8]), ParagraphJustification.LEFT_JUSTIFY, o.font);
        nm.name = rig.name + " · name"; rl.name = rig.name + " · role";
        var tx = mx + bw + fs * 0.45;
        tr(nm, "ADBE Position").setValue([tx, y]);
        tr(rl, "ADBE Position").setValue([tx, y + fs * 0.85]);
        var parts = [bar, nm, rl], d = num(o.duration, 0.6), hold = num(o.hold, 4), slide = fs * 0.9;
        for (var i = 0; i < parts.length; i++) {
            parts[i].parent = rig;
            var L = parts[i], st = t + (i === 0 ? 0 : 0.08 + i * 0.07);
            if (i === 0) {
                tr(L, "ADBE Scale").setValue([100, 100]);
                keys(tr(L, "ADBE Scale"), [[st, [100, 0], 30, 30], [st + d * 0.8, [100, 100], 88, 30]]);
                if (bool(o.out, true)) keys(tr(L, "ADBE Scale"), [[t + d + hold, [100, 100], 30, 30], [t + d + hold + d * 0.7, [100, 0], 30, 80]]);
            } else {
                var P = tr(L, "ADBE Position").value, p0 = [P[0] - slide, P[1]], p1 = [P[0], P[1]];
                keys(tr(L, "ADBE Position"), [[st, p0, 30, 30], [st + d, p1, 90, 30]]);
                keys(tr(L, "ADBE Opacity"), [[st, 0, 30, 30], [st + d * 0.6, 100, 60, 30]]);
                if (bool(o.out, true)) {
                    var ot = t + d + hold + (i - 1) * 0.05;
                    keys(tr(L, "ADBE Position"), [[ot, p1, 30, 30], [ot + d * 0.8, [P[0] - slide * 0.5, P[1]], 30, 80]]);
                    keys(tr(L, "ADBE Opacity"), [[ot, 100, 30, 30], [ot + d * 0.6, 0, 30, 60]]);
                }
            }
        }
        tr(bar, "ADBE Anchor Point").setValue([0, fs * 0.9]); tr(bar, "ADBE Position").setValue([mx, y + fs * 0.9]);
        selectOnly(comp, rig);
        return "Lower third added. Move \"" + rig.name + "\" to place it; edit the texts directly.";
    };

    /* ---------- CHAPTER TITLE: number + title card for long-form videos ---------- */
    T.chapterTitle = function (o) {
        var comp = activeComp(), t = comp.time, W = comp.width, H = comp.height, k = num(o.size, 100) / 100;
        var fs = Math.round(Math.min(W, H) * 0.075 * k), c = centerOf(comp), d = num(o.duration, 0.8), hold = num(o.hold, 2.5);
        var rig = rigNull(comp, "Chapter");
        var made = [];
        if (bool(o.backdrop, true)) {
            var bd = addSolid(comp, rig.name + " · backdrop", hex(o.bgColor, [0.04, 0.04, 0.05]), false);
            made.push(bd);
            keys(tr(bd, "ADBE Opacity"), [[t, 0, 30, 30], [t + d * 0.6, num(o.bgOpacity, 80), 60, 30], [t + d + hold, num(o.bgOpacity, 80), 30, 30], [t + d * 2 + hold, 0, 30, 60]]);
        }
        var nb = mkText(comp, o.number || "01", Math.round(fs * 0.42), hex(o.accent, [1, 0.43, 0.96]), ParagraphJustification.CENTER_JUSTIFY, o.font);
        var ti = mkText(comp, o.title || "Getting started", fs, hex(o.textColor, [1, 1, 1]), ParagraphJustification.CENTER_JUSTIFY, o.font);
        nb.name = rig.name + " · number"; ti.name = rig.name + " · title";
        try { var sp = nb.property("ADBE Text Properties").property("ADBE Text Document"), td = sp.value; td.tracking = 400; sp.setValue(td); } catch (e) { }
        tr(nb, "ADBE Position").setValue([c[0], c[1] - fs * 0.75]);
        tr(ti, "ADBE Position").setValue([c[0], c[1] + fs * 0.35]);
        made.push(nb); made.push(ti);
        for (var i = 0; i < made.length; i++) made[i].parent = rig;
        var items = [nb, ti];
        for (var j = 0; j < items.length; j++) {
            var L = items[j], st = t + 0.1 + j * 0.12, P = tr(L, "ADBE Position").value, p0 = [P[0], P[1] + fs * 0.35], p1 = [P[0], P[1]];
            keys(tr(L, "ADBE Position"), [[st, p0, 30, 30], [st + d, p1, 92, 30], [t + d + hold, p1, 30, 30], [t + d * 2 + hold, [P[0], P[1] - fs * 0.2], 30, 80]]);
            keys(tr(L, "ADBE Opacity"), [[st, 0, 30, 30], [st + d * 0.6, 100, 60, 30], [t + d + hold, 100, 30, 30], [t + d * 1.7 + hold, 0, 30, 60]]);
            if (bool(o.blur, true)) {
                var b = fx(L, "ADBE Gaussian Blur 2", "Soft In");
                var bp = need(L.property("ADBE Effect Parade").property(L.property("ADBE Effect Parade").numProperties), ["Blurriness", "ADBE Gaussian Blur 2-0001"], 1, "Blurriness");
                keys(bp, [[st, fs * 0.25, 30, 30], [st + d * 0.8, 0, 85, 30]]);
            }
        }
        selectOnly(comp, rig);
        return "Chapter title added. Edit the texts directly; move \"" + rig.name + "\" to place it.";
    };

    /* ---------- SYNC: beats & captions ---------- */
    T.beatMarkers = function (o) {
        var comp = activeComp(), src = firstSelected(comp);
        if (!src || !src.hasAudio) throw new Error("Select a layer with audio (music track).");
        selectOnly(comp, src);
        var before = comp.numLayers, id = 0;
        try { id = app.findMenuCommandId("Convert Audio to Keyframes"); } catch (e) { }
        if (!id) throw new Error("Couldn't find Animation > Keyframe Assistant > Convert Audio to Keyframes.");
        app.executeCommand(id);
        if (comp.numLayers === before) throw new Error("Audio conversion didn't run. Click the comp once and try again.");
        var amp = comp.layer(1), p = null;
        try { p = amp.property("ADBE Effect Parade").property("Both Channels").property(1); } catch (e2) { }
        if (!p) { try { p = amp.property("ADBE Effect Parade").property(3).property(1); } catch (e3) { } }
        if (!p || p.numKeys < 3) throw new Error("No audio amplitude found.");
        var n = p.numKeys, max = 0, vals = [], times = [];
        for (var i = 1; i <= n; i++) { var v = p.keyValue(i); vals.push(v); times.push(p.keyTime(i)); if (v > max) max = v; }
        var thr = max * num(o.threshold, 55) / 100, gap = num(o.minGap, 0.25), last = -99, count = 0, mk = comp.markerProperty;
        for (var j = 2; j < n - 1; j++) {
            var rise = vals[j] - vals[j - 2];
            if (vals[j] >= thr && vals[j] >= vals[j - 1] && vals[j] >= vals[j + 1] && rise > max * num(o.sensitivity, 8) / 100 && times[j] - last >= gap) {
                var m = new MarkerValue("beat"); try { m.label = 11; } catch (e4) { }
                mk.setValueAtTime(times[j], m); last = times[j]; count++;
            }
        }
        if (!bool(o.keepAmp, false)) amp.remove();
        restoreSelection(comp, [src]);
        return count + " beat markers added to the comp.";
    };

    T.beatPulse = function (o) {
        var code = '// Exlo Beat Pulse (reacts to comp markers)\nvar m=thisComp.marker, n=0;\n' +
            'if(m.numKeys>0){n=m.nearestKey(time).index; if(m.key(n).time>time) n--;}\n' +
            'if(n==0){value;} else {var t=time-m.key(n).time; value*(1+' + (num(o.amount, 8) / 100) + '*Math.exp(-t*' + num(o.decay, 9) + '));}';
        var n = eachSelectedProperty(activeComp(), function (p) { if (!p.canSetExpression) return false; p.expression = code; });
        return "Beat pulse added to " + n + " property(ies). Uses the comp's markers.";
    };

    T.snapToBeats = function (o) {
        var comp = activeComp(), ls = copyList(selectedLayers(comp, true)), mk = comp.markerProperty;
        if (mk.numKeys < 1) throw new Error("No comp markers. Run \"Beat Markers\" first or add markers.");
        ls.sort(function (a, b) { return a.index - b.index; });
        var every = Math.max(1, num(o.every, 1)), k = 1;
        while (k <= mk.numKeys && mk.keyTime(k) < comp.time - 0.001) k++;
        for (var i = 0; i < ls.length && k <= mk.numKeys; i++) {
            var l = ls[i], len = l.outPoint - l.inPoint;
            l.startTime += mk.keyTime(k) - l.inPoint;
            if (bool(o.trim, true) && k + every <= mk.numKeys) l.outPoint = Math.min(l.inPoint + len, mk.keyTime(k + every));
            k += every;
        }
        return "Snapped " + Math.min(ls.length, mk.numKeys) + " layer(s) to beats.";
    };

    function srtTime(s) {
        var m = s.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
        return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4]) / 1000 : 0;
    }
    T.srtCaptions = function (o) {
        var comp = activeComp();
        var f = File.openDialog("Choose a subtitle file (.srt)", "*.srt");
        if (!f) return "Cancelled.";
        f.encoding = "UTF-8"; f.open("r"); var raw = f.read(); f.close();
        var blocks = raw.replace(/\r/g, "").split(/\n\s*\n/), items = [];
        for (var i = 0; i < blocks.length; i++) {
            var lines = blocks[i].replace(/^\s+|\s+$/g, "").split("\n");
            for (var j = 0; j < lines.length; j++) {
                if (lines[j].indexOf("-->") !== -1) {
                    var tt = lines[j].split("-->"), txt = lines.slice(j + 1).join("\r").replace(/<[^>]+>/g, "");
                    if (bool(o.caps, false)) txt = txt.toUpperCase();
                    items.push([srtTime(tt[0]), srtTime(tt[1]), txt]);
                    break;
                }
            }
        }
        if (!items.length) throw new Error("No captions found in that file.");
        var l = comp.layers.addText(items[0][2]); l.name = uniqueName(comp, "Captions");
        var td = l.property("ADBE Text Properties").property("ADBE Text Document"), doc = td.value;
        doc.fontSize = num(o.size, 64); doc.applyFill = true; doc.fillColor = hex(o.color, [1, 1, 1]);
        doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        try { doc.fauxBold = true; doc.applyStroke = bool(o.outline, true); doc.strokeColor = [0, 0, 0]; doc.strokeWidth = doc.fontSize / 10; doc.strokeOverFill = false; } catch (e) { }
        td.setValue(doc);
        for (var k = 0; k < items.length; k++) {
            doc.text = items[k][2]; td.setValueAtTime(items[k][0], doc);
            if (k + 1 >= items.length || items[k + 1][0] - items[k][1] > 0.05) { doc.text = " "; td.setValueAtTime(items[k][1], doc); }
        }
        var r = l.sourceRectAtTime(items[0][0], false);
        tr(l, "ADBE Anchor Point").setValue([0, r.top + r.height / 2]);
        tr(l, "ADBE Position").setValue([comp.width / 2, comp.height * num(o.height, 78) / 100]);
        tr(l, "ADBE Scale").expression = '// Exlo caption pop\nvar s=text.sourceText, n=0;\nif(s.numKeys>0){n=s.nearestKey(time).index; if(s.key(n).time>time) n--;}\n' +
            'if(n==0){value;} else {var t=Math.min((time-s.key(n).time)/0.18,1); var e=1+2.70158*Math.pow(t-1,3)+1.70158*Math.pow(t-1,2); value*(0.82+0.18*e);}';
        var ds = fx(l, "ADBE Drop Shadow", "Shadow"); setP(ds, ["Opacity", 2], 160); setP(ds, ["Distance", 4], 4); setP(ds, ["Softness", 5], 18);
        startOfComp(l, comp);
        selectOnly(comp, l);
        return items.length + " captions imported into one animated text layer.";
    };

    /* ---------------------------------------------------------- public */

    return {
        ping: function () { return "OK|" + app.version; },
        info: function () {
            var c = app.project && app.project.activeItem;
            if (c && c instanceof CompItem) return "OK|" + c.name + "|" + c.width + "x" + c.height + "|" + c.frameRate.toFixed(2) + "|" + c.selectedLayers.length;
            return "OK|";
        },
        effects: function () { try { return "OK|" + effectsJSON(); } catch (e) { return "ERR|" + e.toString(); } },
        undo: function () { app.executeCommand(16); return "OK|Undone"; },
        run: function (id, o) {
            if (!T[id]) return "ERR|Unknown tool: " + id;
            var r;
            app.beginUndoGroup("Exlo Tools: " + id);
            try { r = "OK|" + (T[id](o || {}) || "Done"); }
            catch (e) { r = "ERR|" + (e.message || e.toString()); }
            app.endUndoGroup();
            return r;
        }
    };
})();
