/* GLBCHAR — 리깅·애니메이션이 들어 있는 GLB(포코피아 주인공 25종)를 게임에 올리는 최소 로더.
   · three.js 코어만으로 glTF 2.0의 노드·스킨·애니메이션을 읽는다(GLTFLoader 없이).
   · load(url) → {scene, clips} 를 만들고, instance() 로 캐릭터 하나를 찍어낸다.
   · 캐시: 같은 모델을 다시 쓰면 다시 내려받지 않는다. 너무 많이 쌓이면 오래된 것부터 비운다.
   · 실패하면 조용히 reject — 게임은 기존 절차적 캐릭터로 계속 돈다. */
window.GLBCHAR = (function () {
  'use strict';

  var CT = { 5120: ['Int8', 1], 5121: ['Uint8', 1], 5122: ['Int16', 2], 5123: ['Uint16', 2], 5125: ['Uint32', 4], 5126: ['Float32', 4] };
  var NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

  /* 포코피아 주인공 GLB의 관절 이름(접두사 없는 마지막 조각으로 맞춘다) */
  var LIMB_BONES = ['arm-1_pivot', 'arm1_pivot', 'leg-1_pivot', 'leg1_pivot',
    'elbow_-1_pivot', 'elbow_1_pivot', 'knee_-1', 'knee_1',
    'wrist_-1_pivot', 'wrist_1_pivot', 'ankle_-1', 'ankle_1'];
  var NEED_BONES = ['arm-1_pivot', 'arm1_pivot', 'leg-1_pivot', 'leg1_pivot',
    'elbow_-1_pivot', 'elbow_1_pivot', 'knee_-1', 'knee_1'];

  function readAccessor(bin, j, idx) {
    var a = j.accessors[idx];
    var bv = j.bufferViews[a.bufferView];
    var ct = CT[a.componentType], comps = NC[a.type];
    var start = (bv.byteOffset || 0) + (a.byteOffset || 0);
    var stride = bv.byteStride || ct[1] * comps;
    var out = new Float32Array(a.count * comps);
    var dv = new DataView(bin);
    var kind = ct[0], size = ct[1];
    for (var k = 0; k < a.count; k++) {
      var o = start + k * stride;
      for (var c = 0; c < comps; c++) {
        var p = o + c * size, v;
        if (kind === 'Float32') v = dv.getFloat32(p, true);
        else if (kind === 'Uint8') v = dv.getUint8(p);
        else if (kind === 'Int8') v = dv.getInt8(p);
        else if (kind === 'Uint16') v = dv.getUint16(p, true);
        else if (kind === 'Int16') v = dv.getInt16(p, true);
        else v = dv.getUint32(p, true);
        if (a.normalized && kind !== 'Float32') v = v / (kind === 'Uint8' ? 255 : kind === 'Uint16' ? 65535 : kind === 'Int8' ? 127 : 32767);
        out[k * comps + c] = v;
      }
    }
    return { data: out, comps: comps, count: a.count };
  }

  function parseGLB(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('not glb');
    var off = 12, json = null, bin = null;
    while (off + 8 <= buf.byteLength) {
      var len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      var body = buf.slice(off + 8, off + 8 + len);
      if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(body));
      else if (type === 0x004E4942) bin = body;
      off += 8 + len;
    }
    if (!json || !bin) throw new Error('glb chunk');
    return { json: json, bin: bin };
  }

  /* 31차 — 신발 밑에 깔린 넓적한 '판' 제거.
     r163 모델의 'Violet sneaker with laces and layered sole' 메시는 세 조각이다:
       · 보라 신발 몸통(높이 0.30)
       · 흰 밑창(높이 0.39)
       · 발 밑에 깔린 얇고 넓은 보라 판(두께 0.044 · 폭 0.36 · 길이 0.59) ← 이게 '발판'처럼 보였다
     두께가 아주 얇고(모델 높이의 2~3%) 발바닥 높이에 있는 넓은 조각을 찾아 숨긴다. */
  function trimSoles(root, THREE) {
    var RE = /(sneaker|shoe|sandal|boot|clog|sole)/i;
    try {
      var kill = [];
      root.traverse(function (o) {
        if (!o.isMesh || !o.geometry) return;
        var nm = String((o.userData && o.userData.glbMeshName) || o.name || '');
        if (!RE.test(nm)) return;
        var g = o.geometry, pos = g.attributes && g.attributes.position;
        if (!pos || pos.count < 3) return;
        var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (var i = 0; i < pos.count; i++) {
          var v = [pos.getX(i), pos.getY(i), pos.getZ(i)];
          for (var k = 0; k < 3; k++) { if (v[k] < mn[k]) mn[k] = v[k]; if (v[k] > mx[k]) mx[k] = v[k]; }
        }
        var h = mx[1] - mn[1], w = mx[0] - mn[0], d = mx[2] - mn[2];
        /* 얇고 넓은 판 — 두께 9cm 이하, 폭 30cm 이상, 길이 40cm 이상, 발 높이 */
        if (h > 0 && h <= 0.09 && w >= 0.30 && d >= 0.40 && mn[1] < 0.45) kill.push(o);
      });
      kill.forEach(function (o) {
        o.visible = false;
        if (o.parent) o.parent.remove(o);
        try { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); } catch (e) { }
      });
      /* 남은 흰 밑창이 신발보다 크게 삐져나오면 옆으로 조금 줄인다 */
      root.traverse(function (o) {
        if (!o.isMesh || !o.geometry || o.visible === false) return;
        var nm = String((o.userData && o.userData.glbMeshName) || o.name || '');
        if (!RE.test(nm)) return;
        var mat = o.material;
        var col = mat && mat.color ? mat.color : null;
        if (!col || !(col.r > 0.86 && col.g > 0.84 && col.b > 0.86)) return;
        var pos = o.geometry.attributes && o.geometry.attributes.position;
        if (!pos) return;
        var cx = 0, cz = 0;
        for (var i = 0; i < pos.count; i++) { cx += pos.getX(i); cz += pos.getZ(i); }
        cx /= pos.count; cz /= pos.count;
        for (i = 0; i < pos.count; i++) {
          pos.setX(i, cx + (pos.getX(i) - cx) * 0.86);
          pos.setZ(i, cz + (pos.getZ(i) - cz) * 0.90);
        }
        pos.needsUpdate = true;
        if (o.geometry.computeVertexNormals) o.geometry.computeVertexNormals();
        if (o.geometry.computeBoundingBox) o.geometry.computeBoundingBox();
        if (o.geometry.computeBoundingSphere) o.geometry.computeBoundingSphere();
      });
    } catch (e) { }
  }

  function build(data, THREE, opt) {
    var j = data.json, bin = data.bin;
    opt = opt || {};
    var toon = opt.toon || null;
    var root = new THREE.Group();
    root.name = 'glbroot';

    /* 관절(조인트) 노드인지 먼저 표시 */
    var isJoint = {};
    (j.skins || []).forEach(function (s) { (s.joints || []).forEach(function (id) { isJoint[id] = true; }); });

    var nodeObj = [];
    var i, n;
    for (i = 0; i < j.nodes.length; i++) {
      n = j.nodes[i];
      var o = isJoint[i] ? new THREE.Bone() : new THREE.Group();
      o.name = 'n' + i;
      /* 원본 노드 이름(arm-1_pivot 등) — 관절을 이름으로 찾을 때 쓴다 */
      o.userData.gltfName = n.name || '';
      if (n.translation) o.position.fromArray(n.translation);
      if (n.rotation) o.quaternion.fromArray(n.rotation);
      if (n.scale) o.scale.fromArray(n.scale);
      nodeObj[i] = o;
    }
    for (i = 0; i < j.nodes.length; i++) {
      n = j.nodes[i];
      if (!n.children) continue;
      for (var c = 0; c < n.children.length; c++) nodeObj[i].add(nodeObj[n.children[c]]);
    }

    /* 37차 — 각 노드의 '경로'(조상 이름 / … / 자기 이름).
       스킨 메시는 glTF 규칙대로 루트에 붙기 때문에 three.js 부모 관계로는
       어느 그룹(예: 'Male before surf') 소속인지 알 수 없다. 그래서 원본 glTF
       노드 계층에서 경로를 미리 계산해 메시 userData.glbPath 에 남긴다. */
    var parentOf = {};
    for (i = 0; i < j.nodes.length; i++) {
      (j.nodes[i].children || []).forEach(function (c) { parentOf[c] = i; });
    }
    function pathOf(idx) {
      var names = [], k = idx, guard = 0;
      while (k != null && guard++ < 40) {
        names.unshift(j.nodes[k].name || ('#' + k));
        k = parentOf[k];
      }
      return names.join(' / ');
    }

    /* 재질 — glTF 기본 PBR 색만 쓴다(텍스처 없는 모델) */
    var mats = (j.materials || []).map(function (m) {
      var pbr = m.pbrMetallicRoughness || {};
      var col = pbr.baseColorFactor || [0.8, 0.8, 0.8, 1];
      var c = new THREE.Color().setRGB(col[0], col[1], col[2]);
      var mat;
      if (toon) mat = toon(c.getHex());
      else mat = new THREE.MeshLambertMaterial({ color: c });
      if (m.doubleSided) mat = mat.clone(), mat.side = THREE.DoubleSide;
      return mat;
    });
    function matAt(k) { return mats[k] || (mats[0] || new THREE.MeshLambertMaterial({ color: 0xdddddd })); }
    /* 26차 — 머리카락 재질 찾기.
       r163 모델은 재질 이름이 없어 예전에는 '갈색 계열'이라는 색 조건으로 찾았는데,
       입(continuous_smile)도 갈색이라 같이 물들고, 색을 바꿔도 일부 갈래가 남았다.
       이제는 메시의 높이(정수리)로 찾는다 — 머리 꼭대기까지 올라오면서 높이를 가진 재질만 머리카락. */
    var matY = {};
    var topY = 0;
    (j.meshes || []).forEach(function (mesh) {
      (mesh.primitives || []).forEach(function (prim) {
        var ai = prim.attributes && prim.attributes.POSITION;
        if (ai == null || !j.accessors[ai]) return;
        var ac = j.accessors[ai], mn = ac.min, mx = ac.max, mi = prim.material;
        if (mi == null || !mn || !mx) return;
        var rec = matY[mi] || (matY[mi] = { min: 1e9, max: -1e9, n: 0 });
        rec.min = Math.min(rec.min, mn[1]); rec.max = Math.max(rec.max, mx[1]); rec.n++;
        if (mx[1] > topY) topY = mx[1];
      });
    });
    function skinLike(k) {
      var m = mats[k]; if (!m || !m.color) return false;
      var c = m.color;
      /* 살색(얼굴·팔·다리) — 밝은 살구빛은 머리카락이 아니다 */
      return c.r > 0.88 && c.g > 0.55 && c.b > 0.42 && c.r > c.g && c.g > c.b;
    }
    var hairIdx = [];
    Object.keys(matY).forEach(function (k) {
      var r = matY[k];
      /* 정수리(top)까지 닿고, 위아래로 머리카락 두께만큼(모델 높이의 9% 이상) 이어지며,
         얼굴(살색)이 아닌 재질 */
      if (topY > 0 && r.max >= topY * 0.94 && (r.max - r.min) >= topY * 0.09 && !skinLike(k)) hairIdx.push(Number(k));
    });
    /* 높이 정보가 없는 모델은 예전처럼 색으로 찾되, 아주 작은 메시(입·눈)는 뺀다 */
    if (!hairIdx.length) {
      Object.keys(matY).forEach(function (k) {
        var m = mats[k];
        if (!m || !m.color) return;
        var c = m.color, r2 = c.r, g2 = c.g, b2 = c.b;
        var big = matY[k] && (matY[k].max - matY[k].min) >= topY * 0.09;
        if (big && r2 > 0.26 && r2 < 0.66 && g2 > 0.12 && g2 < 0.46 && b2 < 0.36 && r2 > g2 * 1.25) hairIdx.push(Number(k));
      });
    }
    var hairMats = hairIdx.map(function (k) { return mats[k]; }).filter(Boolean);
    hairMats.forEach(function (m) { m.userData.hair = true; m.userData.hairBase = m.color.getHex(); });

    /* 옷 부위 재질 — 재질 이름이 없어 색으로 판별한다(옛 색 기억) */
    var partMats = { top: [], bottom: [], shoe: [] };
    mats.forEach(function (m) {
      if (!m || !m.color) return;
      var c = m.color, r = c.r, g = c.g, b = c.b;
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (m.userData.hair) return;
      /* 튜닉(보라 계열): r<b, g<r — 자줏빛 옷 */
      if (b > r * 1.15 && r > g * 1.1 && lum < 0.55) partMats.top.push(m);
      /* 신발(진한 보라·남색 계열, 어두움) */
      else if (b > r * 1.2 && lum < 0.30) partMats.shoe.push(m);
      /* 바지(회보라·남색 계열, 중간 밝기) */
      else if (b >= r && Math.abs(r - b) < 0.30 && lum > 0.28 && lum < 0.62) partMats.bottom.push(m);
    });
    Object.keys(partMats).forEach(function (k) {
      partMats[k].forEach(function (m) { m.userData.part = k; m.userData.partBase = m.color.getHex(); });
    });

    /* 스킨(관절 묶음·역바인드 행렬) — 한 번만 만든다 */
    var skels = (j.skins || []).map(function (s) {
      var bones = (s.joints || []).map(function (id) { return nodeObj[id]; });
      var inv = [];
      if (s.inverseBindMatrices != null) {
        var ibm = readAccessor(bin, j, s.inverseBindMatrices).data;
        for (var k = 0; k < bones.length; k++) inv.push(new THREE.Matrix4().fromArray(ibm, k * 16));
      } else {
        for (var k2 = 0; k2 < bones.length; k2++) inv.push(new THREE.Matrix4());
      }
      return new THREE.Skeleton(bones, inv);
    });

    function geometryOf(prim) {
      var g = new THREE.BufferGeometry();
      var P = readAccessor(bin, j, prim.attributes.POSITION);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.data), 3));
      if (prim.attributes.NORMAL != null) {
        var N = readAccessor(bin, j, prim.attributes.NORMAL);
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N.data), 3));
      } else g.computeVertexNormals();
      if (prim.attributes.JOINTS_0 != null) {
        var J = readAccessor(bin, j, prim.attributes.JOINTS_0);
        var W = readAccessor(bin, j, prim.attributes.WEIGHTS_0);
        g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(J.data), 4));
        g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(W.data), 4));
      }
      if (prim.indices != null) {
        var I = readAccessor(bin, j, prim.indices);
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(I.data), 1));
      }
      return g;
    }

    var skinned = [];
    for (i = 0; i < j.nodes.length; i++) {
      n = j.nodes[i];
      if (n.mesh == null) continue;
      var mesh = j.meshes[n.mesh];
      var prims = mesh.primitives || [];
      var parts = [];
      for (var q = 0; q < prims.length; q++) {
        var prim = prims[q];
        var geo = geometryOf(prim);
        if (n.skin != null && prim.attributes.JOINTS_0 != null) {
          var sm = new THREE.SkinnedMesh(geo, matAt(prim.material));
          sm.name = 'm' + i + '_' + q;
          sm.userData.glbMeshName = mesh.name || '';
          sm.userData.glbPath = pathOf(i);
          sm.bind(skels[n.skin]);
          sm.frustumCulled = false;
          sm.castShadow = false;
          parts.push({ mesh: sm, skin: true });
        } else {
          var mm = new THREE.Mesh(geo, matAt(prim.material));
          mm.name = 'm' + i + '_' + q;
          mm.userData.glbMeshName = mesh.name || '';
          mm.userData.glbPath = pathOf(i);
          mm.castShadow = false;
          parts.push({ mesh: mm, skin: false });
        }
      }
      if (parts.length === 1 && parts[0].skin) {
        skinned.push(parts[0].mesh);
      } else if (parts.length === 1) {
        nodeObj[i].add(parts[0].mesh);
      } else {
        for (var r = 0; r < parts.length; r++) {
          if (parts[r].skin) skinned.push(parts[r].mesh);
          else nodeObj[i].add(parts[r].mesh);
        }
      }
    }
    /* 스킨 메시는 노드 변형을 무시하고 루트에 붙인다(glTF 규칙) */
    for (i = 0; i < skinned.length; i++) root.add(skinned[i]);

    /* 씬 루트 노드 */
    var scene = j.scenes && j.scenes[j.scene || 0];
    var roots = (scene && scene.nodes) || [];
    if (!roots.length) {
      for (i = 0; i < j.nodes.length; i++) if (!j.nodes.some(function (nn) { return (nn.children || []).indexOf(i) >= 0; })) roots.push(i);
    }
    for (i = 0; i < roots.length; i++) if (nodeObj[roots[i]]) root.add(nodeObj[roots[i]]);

    /* 애니메이션 클립 */
    var clips = [];
    (j.animations || []).forEach(function (a, ai) {
      var tracks = [];
      (a.channels || []).forEach(function (ch) {
        var s = a.samplers[ch.sampler];
        if (!s) return;
        var times = readAccessor(bin, j, s.input).data;
        var vals = readAccessor(bin, j, s.output);
        var nm = 'n' + ch.target.node;
        var path = ch.target.path;
        if (path === 'rotation') tracks.push(new THREE.QuaternionKeyframeTrack(nm + '.quaternion', times, vals.data));
        else if (path === 'translation') tracks.push(new THREE.VectorKeyframeTrack(nm + '.position', times, vals.data));
        else if (path === 'scale') tracks.push(new THREE.VectorKeyframeTrack(nm + '.scale', times, vals.data));
      });
      if (tracks.length) clips.push(new THREE.AnimationClip(a.name || ('clip' + ai), -1, tracks));
    });

    /* 사람형 리깅(팔·다리 관절)인지 — 이름이 겹치는 모델(수상·상자 변신형은 남/녀 두 벌)은 제외 */
    var limbIdx = {}, limbDup = {}, limbCnt = 0;
    for (i = 0; i < j.nodes.length; i++) {
      var raw = j.nodes[i].name || '';
      var sn = raw.indexOf('/') >= 0 ? raw.slice(raw.lastIndexOf('/') + 1) : raw;
      if (LIMB_BONES.indexOf(sn) < 0 && sn !== 'motion_root') continue;
      if (limbIdx[sn] == null) { limbIdx[sn] = i; if (LIMB_BONES.indexOf(sn) >= 0) limbCnt++; }
      else limbDup[sn] = 1;
    }
    var human = limbCnt >= NEED_BONES.length;
    for (i = 0; i < NEED_BONES.length; i++) if (limbIdx[NEED_BONES[i]] == null || limbDup[NEED_BONES[i]]) human = false;
    /* 바인딩된 클립의 팔·다리 트랙은 12.6°·24.1°짜리 작은 흔들림뿐이다 —
       절차 레이어가 대신 움직이므로 걷기·달리기·대기에서는 걷어낸다(뿌리 상하 흔들림도 우리가 맞춘다) */
    if (human) {
      var stripT = {};
      for (i = 0; i < LIMB_BONES.length; i++) if (limbIdx[LIMB_BONES[i]] != null) stripT['n' + limbIdx[LIMB_BONES[i]] + '.quaternion'] = 1;
      if (limbIdx['motion_root'] != null) stripT['n' + limbIdx['motion_root'] + '.position'] = 1;
      clips.forEach(function (cl) {
        if (!/^(Idle|Walk|Run)$/.test(cl.name)) return;
        cl.tracks = cl.tracks.filter(function (tr) { return !stripT[tr.name]; });
      });
    }

    /* 31차 — 신발 밑에 붙어 있던 넓적한 판(레이어드 솔)을 신발 모양으로 다듬는다.
       r163 모델의 'Violet sneaker with laces and layered sole' 메시는 발바닥 부분이
       신발보다 훨씬 넓은 네모 판으로 만들어져 있어, 발 밑에 발판이 깔린 것처럼 보였다.
       아래로 갈수록 폭을 줄여(테이퍼) 실제 신발 밑창처럼 만든다. */
    trimSoles(root, THREE);

    /* 키(height)에 맞춰 크기·발바닥 위치 정리 — 스킨 메시 바운딩은 바인드 포즈 기준 */
    root.updateMatrixWorld(true);
    var box = new THREE.Box3();
    root.traverse(function (o) {
      if (!o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      var b = o.geometry.boundingBox.clone();
      b.applyMatrix4(o.matrixWorld);
      box.union(b);
    });
    var size = new THREE.Vector3(); box.getSize(size);
    var info = { height: size.y || 1, bottom: box.min.y || 0, human: human, clips: clips.map(function (c) { return c.name; }) };
    if (opt.fit) {
      var s = (opt.height || 1.45) / (size.y || 1);
      root.scale.setScalar(s);
      root.position.y = -box.min.y * s;
    }
    if (opt.yaw) root.rotation.y = opt.yaw;

    return { scene: root, clips: clips, info: info, hairMats: hairMats, partMats: partMats };
  }

  /* ── 불러오기·캐시 ─────────────────────────────── */
  var mem = {};        // url -> {data|promise}
  var built = {};      // url -> {scene, clips}  (기본형은 계속, 나머지는 최근 몇 개만)
  var order = [];
  var KEEP = 5;

  function fetchBuf(url) {
    if (mem[url] && mem[url].buf) return Promise.resolve(mem[url].buf);
    if (mem[url] && mem[url].p) return mem[url].p;
    var p = fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      mem[url] = { buf: buf };
      return buf;
    }).catch(function (e) { delete mem[url]; throw e; });
    mem[url] = { p: p };
    return p;
  }

  function load(url, THREE, opt) {
    if (built[url]) return Promise.resolve(built[url]);
    return fetchBuf(url).then(function (buf) {
      var data = parseGLB(buf);
      var out = build(data, THREE, opt);
      out.pin = !!(opt && (opt.pin || opt.keep));   /* 기본형·미리 만든 변신 모델은 비우지 않는다 */
      built[url] = out;
      order = order.filter(function (u) { return u !== url; });
      order.push(url);
      /* 메모리: 오래 쓴 모델부터 비운다(지금 쓰는 건 dispose 하지 않는다) */
      var guard = order.length;
      while (order.length > (opt && opt.keep ? opt.keep : KEEP) && guard-- > 0) {
        var old = order.shift();
        var b2 = built[old];
        if (!b2) continue;
        if (b2.inUse || b2.pin) { order.push(old); continue; }   /* 지금 쓰거나 고정한 모델은 건너뛴다 */
        try {
          b2.scene.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
        } catch (e) { }
        delete built[old];
      }
      return out;
    });
  }

  /* ── 사람형 리깅 절차 보행 레이어 ────────────────────────────────────
     GLB에 들어 있는 Idle/Walk/Run 클립은 관절 회전이 12.6°·24.1°짜리 아주 작은
     흔들림뿐이고, 대기 자세는 팔을 옆으로 벌린 바인드 포즈 그대로다.
     그래서 걷거나 달려도 팔·다리가 거의 움직이지 않고, 서 있을 때는 T자 자세가 된다.
     관절 뼈(arm-1_pivot·leg1_pivot·elbow_·knee_·ankle_)를 이름으로 찾아
       · 팔을 자연스럽게 내린 대기 자세
       · 이동 위상에 맞춘 팔·다리 스윙, 무릎·팔꿈치 굽힘, 발이 땅에 닿는 상하 흔들림
     을 절차적으로 얹는다. 각도·속도 기준은 기존 절차 캐릭터(js/human.js)와 같다. */
  function shortName(o) {
    var n = (o.userData && o.userData.gltfName) || '';
    if (!n) return '';
    var i = n.lastIndexOf('/');
    return i >= 0 ? n.slice(i + 1) : n;
  }

  function makeRig(g, THREE) {
    var map = {}, i;
    g.traverse(function (o) {
      var k = shortName(o);
      if (!k) return;
      if (LIMB_BONES.indexOf(k) < 0 && k !== 'world' && k !== 'motion_root') return;
      if (map[k] === undefined) map[k] = o;
      else if (map[k] && map[k] !== o) map[k] = null;   /* 이름 중복이면 쓰지 않는다 */
    });
    for (i = 0; i < NEED_BONES.length; i++) if (!map[NEED_BONES[i]]) return null;
    g.updateMatrixWorld(true);

    var rig = { ph: 0, t: 0, bones: {}, rest: {}, adduct: {}, k: 1, legLen: 0.72 };
    rig.k = Math.abs(g.scale.y) || 1;
    var va = new THREE.Vector3(), vb = new THREE.Vector3(), qp = new THREE.Quaternion(), qi = new THREE.Quaternion();
    var AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);

    /* 팔을 내리는 각도 — 지금 팔 방향(어깨→손목)을 아래(조금 바깥)로 돌린다 */
    function armDown(pivKey, tipKey, side) {
      var piv = map[pivKey], tip = map[tipKey] || null;
      var q = new THREE.Quaternion();
      if (!tip || !piv.parent) return q;
      piv.getWorldPosition(va); tip.getWorldPosition(vb);
      var d = vb.clone().sub(va);
      piv.parent.getWorldQuaternion(qp); qi.copy(qp).invert();
      d.applyQuaternion(qi);                       /* 어깨 부모 기준 방향 */
      var sx = side || (d.x < 0 ? -1 : 1);
      var cur = Math.atan2(d.y, d.x);
      var want = Math.atan2(-1, sx * 0.20);        /* 아래로, 살짝 바깥으로 */
      var delta = want - cur;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      if (delta > 1.38) delta = 1.38; if (delta < -1.38) delta = -1.38;
      q.setFromAxisAngle(AZ, delta);
      return q;
    }
    rig.adduct.L = armDown('arm-1_pivot', 'wrist_-1_pivot');
    rig.adduct.R = armDown('arm1_pivot', 'wrist_1_pivot');

    /* 뼈·기본 자세 등록 */
    function reg(key, bone) { if (!bone) return; rig.bones[key] = bone; rig.rest[key] = bone.quaternion.clone(); }
    reg('armL', map['arm-1_pivot']); reg('armR', map['arm1_pivot']);
    reg('legL', map['leg-1_pivot']); reg('legR', map['leg1_pivot']);
    reg('elbL', map['elbow_-1_pivot']); reg('elbR', map['elbow_1_pivot']);
    reg('kneeL', map['knee_-1']); reg('kneeR', map['knee_1']);
    reg('ankL', map['ankle_-1']); reg('ankR', map['ankle_1']);
    reg('wristL', map['wrist_-1_pivot']); reg('wristR', map['wrist_1_pivot']);
    reg('world', map['world']);
    rig.mr = map['motion_root'] || null;

    /* 손목 비틀기(회내) — 팔을 내렸을 때 손바닥이 허벅지(몸통) 쪽, 손등이 몸 바깥쪽을 보게.
       전완의 긴 축(팔꿈치→손목)은 팔꿈치 뼈의 로컬 좌표계에서 항상 같은 방향이므로
       그 축 둘레로 손목을 ±90° 돌려 주기만 하면 된다(좌/우는 부호가 반대). */
    function forearmAxis(elbKey, wrKey) {
      var e = map[elbKey], w = map[wrKey];
      if (!e || !w) return null;
      var v = w.position.clone().sub(e.position);
      if (v.lengthSq() < 1e-8) return null;
      return v.normalize();
    }
    rig.rollL = forearmAxis('elbow_-1_pivot', 'wrist_-1_pivot');
    rig.rollR = forearmAxis('elbow_1_pivot', 'wrist_1_pivot');

    /* 다리 길이(모델 단위) — 스윙할 때 골반을 그만큼 낮춰 발이 땅에 닿게 한다 */
    var hip = map['leg-1_pivot'], ank = map['ankle_-1'] || map['leg-1_pivot'];
    if (hip && ank) {
      hip.getWorldPosition(va); ank.getWorldPosition(vb);
      rig.legLen = Math.max(0.3, (va.y - vb.y) / (rig.k || 1));
    }
    return rig;
  }

  function makeStepper(rig, THREE, actions) {
    var AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
    var q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qt = new THREE.Quaternion();
    function wgt(a) { return (a && a.isRunning && a.isRunning()) ? a.getEffectiveWeight() : 0; }
    /* qt(절차 자세)로 덮어쓰되, 다른 클립이 넘겨받는 중이면 그만큼만 섞는다 */
    function put(bone, blend) {
      if (!bone) return;
      if (blend >= 0.999) bone.quaternion.copy(qt);
      else if (blend > 0.002) bone.quaternion.slerp(qt, blend);
    }
    return function (dt) {
      rig.t += dt;
      var wi = wgt(actions.Idle), ww = wgt(actions.Walk), wr = wgt(actions.Run);
      var sum = wi + ww + wr;
      var k = Math.min(1, sum);
      if (k > 0.002) {
        var rate = sum > 0.001 ? (wi * 2.0 + ww * 9.2 + wr * 15.5) / sum : 2.0;
        rig.ph += dt * rate;
      }
      var s = Math.sin(rig.ph), c = Math.cos(rig.ph);
      var ampLeg = ww * 0.56 + wr * 0.86;
      var ampArm = ww * 0.55 + wr * 0.86;
      var legL = s * ampLeg, legR = -legL;
      var armL = -s * ampArm, armR = -armL;
      var sway = wi * 0.022 * Math.sin(rig.t * 1.7);
      armL += sway; armR -= sway;
      /* 무릎은 다리가 몸 아래를 지나 앞으로 나갈 때 가장 많이 굽는다(발을 끌지 않게) */
      var kneeAmp = ww * 0.85 + wr * 1.10;
      var kneeL = 0.04 + kneeAmp * Math.max(0, -c);
      var kneeR = 0.04 + kneeAmp * Math.max(0, c);
      var elbL = -(0.16 + Math.max(0, -armL) * 0.55 + wr * 0.30);
      var elbR = -(0.16 + Math.max(0, -armR) * 0.55 + wr * 0.30);
      var ankL = -(legL * 0.5 + kneeL * 0.6), ankR = -(legR * 0.5 + kneeR * 0.6);

      if (k > 0.002) {
        q.setFromAxisAngle(AX, legL); qt.copy(rig.rest.legL).premultiply(q); put(rig.bones.legL, k);
        q.setFromAxisAngle(AX, legR); qt.copy(rig.rest.legR).premultiply(q); put(rig.bones.legR, k);
        q.setFromAxisAngle(AX, kneeL); qt.copy(rig.rest.kneeL).premultiply(q); put(rig.bones.kneeL, k);
        q.setFromAxisAngle(AX, kneeR); qt.copy(rig.rest.kneeR).premultiply(q); put(rig.bones.kneeR, k);
        q.setFromAxisAngle(AX, ankL); qt.copy(rig.rest.ankL).premultiply(q); put(rig.bones.ankL, k);
        q.setFromAxisAngle(AX, ankR); qt.copy(rig.rest.ankR).premultiply(q); put(rig.bones.ankR, k);
        q.setFromAxisAngle(AX, armL); q2.copy(rig.adduct.L); q.multiply(q2); qt.copy(rig.rest.armL).premultiply(q); put(rig.bones.armL, k);
        q.setFromAxisAngle(AX, armR); q2.copy(rig.adduct.R); q.multiply(q2); qt.copy(rig.rest.armR).premultiply(q); put(rig.bones.armR, k);
        q.setFromAxisAngle(AX, elbL); qt.copy(rig.rest.elbL).premultiply(q); put(rig.bones.elbL, k);
        q.setFromAxisAngle(AX, elbR); qt.copy(rig.rest.elbR).premultiply(q); put(rig.bones.elbR, k);
        /* 손목 — 손바닥이 몸통 쪽, 손등이 바깥쪽 (전완 축 둘레 ±90°) */
        if (rig.rollL) { q.setFromAxisAngle(rig.rollL, -Math.PI / 2); qt.copy(rig.rest.wristL).premultiply(q); put(rig.bones.wristL, k); }
        if (rig.rollR) { q.setFromAxisAngle(rig.rollR, Math.PI / 2); qt.copy(rig.rest.wristR).premultiply(q); put(rig.bones.wristR, k); }
      }
      /* 몸통 — 달릴 때 살짝 앞으로 기울고 좌우로 흔들린다(클립이 건드리지 않는 노드) */
      if (rig.bones.world && rig.rest.world) {
        var lean = (ww * 0.03 + wr * 0.13) * k;
        var roll = Math.sin(rig.ph) * (ww * 0.02 + wr * 0.03) * k;
        q.setFromAxisAngle(AX, lean); q2.setFromAxisAngle(AZ, roll); q.multiply(q2);
        qt.copy(rig.rest.world).premultiply(q);
        rig.bones.world.quaternion.copy(qt);
      }
      /* 상하 흔들림 — 다리를 벌린 만큼 골반을 낮춰 발이 땅을 딛게 */
      if (rig.mr && k > 0.002) {
        var drop = rig.legLen * (1 - Math.cos(Math.max(Math.abs(legL), Math.abs(legR))));
        var bob = ww * 0.004 + wr * 0.010 * Math.abs(Math.cos(rig.ph)) + wi * 0.003 * Math.sin(rig.t * 1.6);
        /* 점프·기술 클립이 움직이는 중이면(k<1) 그 값을 섞어 남긴다 */
        rig.mr.position.y = (bob - drop) * k + rig.mr.position.y * (1 - k);
      }
    };
  }

  /* ══════════ 36차 — 정적 리그(수상이동형 10_surf 전용) ══════════
     수상이동형은 108메시·48재질의 SkinnedMesh(관절 245개)라서, 클립·믹서·재질 장식이
     프레임마다 조금만 어긋나도 몸의 일부가 한 프레임씩 사라지거나 깜박이는 일이 생겼다.
     → 모델을 딱 한 번, 원하는 클립의 한 프레임 자세로 **구워서(bake)** 스키닝 없는
       평범한 Mesh 묶음으로 만든다. 그 뒤로 이 그룹은 관절·클립·재질 장식과 완전히 무관하다.
     · opt.clip(기본 'SurfInPlaceLoop')의 opt.time(기본 0.35초) 자세를 기준으로 굽는다
     · 모든 메시 frustumCulled = false (카메라를 돌려도 조각이 잘려 나가지 않는다)
     · 좌표는 '모델이 놓일 부모(playerObj)' 기준 — 그룹은 항등 변환으로 붙인다
    */
  /* 행렬이 0/NaN 인지(쓸 수 없는 관절) */
  function matDead(m) {
    var e = m.elements;
    for (var i = 0; i < 16; i++) if (!isFinite(e[i])) return true;
    return e[0] === 0 && e[1] === 0 && e[2] === 0 && e[4] === 0 && e[5] === 0 &&
      e[6] === 0 && e[8] === 0 && e[9] === 0 && e[10] === 0 && e[12] === 0 && e[13] === 0 && e[14] === 0;
  }

  function bakeSkinned(sm, THREE) {
    var geo = sm.geometry, pos = geo.attributes.position;
    var si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    var nrm = geo.attributes.normal;
    var sk = sm.skeleton;
    if (!pos || !si || !sw || !sk) return null;
    var n = pos.count;
    var out = new THREE.BufferGeometry();
    var P3 = new Float32Array(n * 3);
    var N3 = nrm ? new Float32Array(n * 3) : null;
    /* 뼈별 (bone.matrixWorld × inverseBind) — 굽는 동안 고정이다 */
    var M = [], N = sm.bindMatrix ? sm.bindMatrix.clone() : new THREE.Matrix4();
    var live = 0;
    for (var b = 0; b < sk.bones.length; b++) {
      var m = new THREE.Matrix4().multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
      m.multiply(N);
      if (!matDead(m)) live++;
      M.push(m);
    }
    /* 뼈 행렬이 전부 0(장면에 붙지 않은 관절)이면 굽지 않는다 — 호출한 쪽이
       '바인드 포즈 그대로'로 처리한다(정점이 원점에 뭉개지는 것을 막는다). */
    if (!live) return null;
    var inm = [], i;
    for (i = 0; i < M.length; i++) inm.push(new THREE.Matrix3().getNormalMatrix(M[i]));
    for (i = 0; i < n; i++) {
      var px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var ox = nrm ? nrm.getX(i) : 0, oy = nrm ? nrm.getY(i) : 0, oz = nrm ? nrm.getZ(i) : 0;
      for (var k = 0; k < 4; k++) {
        var w = sw.getComponent(i, k);
        if (!w) continue;
        var bi = si.getComponent(i, k);
        var mm = M[bi];
        if (!mm) continue;
        var e = mm.elements;
        px += w * (e[0] * vx + e[4] * vy + e[8] * vz + e[12]);
        py += w * (e[1] * vx + e[5] * vy + e[9] * vz + e[13]);
        pz += w * (e[2] * vx + e[6] * vy + e[10] * vz + e[14]);
        if (N3) {
          var q = inm[bi].elements;
          nx += w * (q[0] * ox + q[3] * oy + q[6] * oz);
          ny += w * (q[1] * ox + q[4] * oy + q[7] * oz);
          nz += w * (q[2] * ox + q[5] * oy + q[8] * oz);
        }
      }
      P3[i * 3] = px; P3[i * 3 + 1] = py; P3[i * 3 + 2] = pz;
      if (N3) { N3[i * 3] = nx; N3[i * 3 + 1] = ny; N3[i * 3 + 2] = nz; }
    }
    out.setAttribute('position', new THREE.BufferAttribute(P3, 3));
    if (N3) {
      var nn = new THREE.BufferAttribute(N3, 3);
      for (var j = 0; j < N3.length; j += 3) {
        var l = Math.hypot(N3[j], N3[j + 1], N3[j + 2]);
        if (l > 1e-6) { N3[j] /= l; N3[j + 1] /= l; N3[j + 2] /= l; }
      }
      out.setAttribute('normal', nn);
    }
    if (geo.index) out.setIndex(geo.index.clone());
    if (!N3 && out.computeVertexNormals) out.computeVertexNormals();
    out.computeBoundingBox(); out.computeBoundingSphere();
    return out;
  }

  function staticRig(src, THREE, opt) {
    opt = opt || {};
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
    var inst = instance(src, THREE);
    var g = inst.group;
    var clip = opt.clip || 'Idle';
    try { inst.play(clip, 0); } catch (e) { }
    try { inst.mixer.update(opt.time == null ? 0.35 : Number(opt.time) || 0); } catch (e) { }
    g.updateMatrixWorld(true);
    var out = new THREE.Group();
    out.name = opt.name || 'staticrig';
    /* 37차 — 필요한 부분만 골라 굽는다.
       · keepPath : 이 정규식에 맞는 glTF 노드 경로만 남긴다(수상이동형 = 'Transformed aquatic character')
       · skipPath : 이 정규식에 맞는 경로는 뺀다(사람 몸·신발·물 변신 링)
       · pivots   : [{name, re, anchor:{x:'max',y:'mid',z:'mid'}}] — 메시를 회전 피벗 Group 으로 분리
       → 수상이동형에 얹혀 있던 사람 팔·다리·몸통·신발이 리그에 아예 들어오지 않고,
         지느러미·꼬리만 각자의 축으로 흔들 수 있게 된다. */
    var keepPath = opt.keepPath ? new RegExp(opt.keepPath, 'i') : null;
    var skipPath = opt.skipPath ? new RegExp(opt.skipPath, 'i') : null;
    var pivots = opt.pivots || [];
    var nin = 0, nmesh = 0, skipped = 0;
    var jobs = [], groups = {};
    function ruleFor(path) {
      for (var pi = 0; pi < pivots.length; pi++) {
        var pr = pivots[pi];
        var re = pr.re instanceof RegExp ? pr.re : new RegExp(String(pr.re || ''), 'i');
        if (re.test(path)) return pr;
      }
      return null;
    }
    function groupKey(rule) { return rule.name || ('piv' + pivots.indexOf(rule)); }
    /* 1단계 — 남길 메시를 굽고 피벗 규칙별로 모은다 */
    g.traverse(function (o) {
      if (!o.isMesh && !o.isSkinnedMesh) return;
      if (o.visible === false) return;
      var pth = String((o.userData && o.userData.glbPath) || (o.userData && o.userData.glbMeshName) || o.name || '');
      if (keepPath && !keepPath.test(pth)) { skipped++; return; }
      if (skipPath && skipPath.test(pth)) { skipped++; return; }
      var geo = null, baked = false;
      if (o.isSkinnedMesh) { geo = bakeSkinned(o, THREE); baked = !!geo; }
      if (!geo && o.geometry) geo = o.geometry.clone();
      if (!geo) return;
      if (!baked) {
        /* 일반 메시는 노드 변환을 지오메트리에 직접 굽는다 */
        o.updateMatrixWorld(true);
        geo.applyMatrix4(o.matrixWorld);
      }
      if (!geo.boundingBox) geo.computeBoundingBox();
      var rule = ruleFor(pth);
      var jb = { geo: geo, mat: o.material, name: o.name || ('m' + nmesh), path: pth, rule: rule, meshName: (o.userData && o.userData.glbMeshName) || '' };
      jobs.push(jb);
      if (rule && geo.boundingBox) {
        var key = groupKey(rule), gb = groups[key] || (groups[key] = { rule: rule, bb: null });
        var bx = geo.boundingBox;
        if (!gb.bb) gb.bb = { min: bx.min.clone(), max: bx.max.clone() };
        else { gb.bb.min.min(bx.min); gb.bb.max.max(bx.max); }
      }
    });
    /* 2단계 — 피벗 위치(회전축)를 정하고 그 축 기준으로 메시를 다시 놓는다 */
    function anchorVal(bb, spec, axis) {
      if (spec === 'min') return bb.min[axis];
      if (spec === 'max') return bb.max[axis];
      return (bb.min[axis] + bb.max[axis]) / 2;
    }
    var pivotOf = {};
    Object.keys(groups).forEach(function (k) {
      var G2 = groups[k];
      if (!G2.bb) return;
      var a = G2.rule.anchor || {};
      var p = new THREE.Vector3(anchorVal(G2.bb, a.x, 'x'), anchorVal(G2.bb, a.y, 'y'), anchorVal(G2.bb, a.z, 'z'));
      if (G2.rule.pivot) p.fromArray(G2.rule.pivot);
      var pg = new THREE.Group();
      pg.name = k;
      pg.position.copy(p);
      out.add(pg);
      pivotOf[k] = pg;
      out.userData.parts = out.userData.parts || {};
      out.userData.parts[k] = pg;
    });
    jobs.forEach(function (j) {
      var geo = j.geo, target = out;
      if (j.rule) {
        var pg = pivotOf[groupKey(j.rule)];
        if (pg) { geo.translate(-pg.position.x, -pg.position.y, -pg.position.z); target = pg; }
      }
      var mesh = new THREE.Mesh(geo, j.mat);
      mesh.name = j.name;
      mesh.userData.glbMeshName = j.meshName || '';
      mesh.userData.glbPath = j.path;
      mesh.castShadow = true; mesh.receiveShadow = false;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      target.add(mesh);
      nmesh++;
      if (geo.attributes && geo.attributes.position) nin += geo.attributes.position.count;
    });
    out.userData.static = true;
    out.userData.verts = nin;
    out.userData.meshes = nmesh;
    out.userData.skipped = skipped;
    out.userData.bakeMs = t0 ? Math.round(((performance.now() - t0)) * 10) / 10 : 0;
    try { inst.dispose(); } catch (e) { }
    return out;
  }

  function cloneRig(src, THREE) {
    var g = src.scene.clone(true);
    var byName = {};
    g.traverse(function (o) { if (o.name) byName[o.name] = o; });
    var origSk = [], cloneSk = [];
    src.scene.traverse(function (o) { if (o.isSkinnedMesh) origSk.push(o); });
    g.traverse(function (o) { if (o.isSkinnedMesh) cloneSk.push(o); });
    for (var i = 0; i < cloneSk.length; i++) {
      var om = origSk[i];
      if (!om) continue;
      var bones = om.skeleton.bones.map(function (b) { return byName[b.name] || b; });
      cloneSk[i].bind(new THREE.Skeleton(bones, om.skeleton.boneInverses));
    }
    return g;
  }

  /* 31차 — 제스처 포즈(앉기·눕기·엎드리기·손흔들기·만세).
     클립(mixer)이 매 프레임 관절을 덮어쓰므로, 클립 갱신 뒤에 얹는다. */
  function applyPose(inst, dt) {
    var rig = inst.rig; if (!rig || !rig.bones) return;
    var k = inst.poseKind;
    inst.poseT = (inst.poseT || 0) + dt;
    var t = inst.poseT;
    var AX = inst._ax || (inst._ax = new THREE.Vector3(1, 0, 0));
    var AZ = inst._az || (inst._az = new THREE.Vector3(0, 0, 1));
    var q = inst._q || (inst._q = new THREE.Quaternion());
    var q2 = inst._q2 || (inst._q2 = new THREE.Quaternion());
    var B = rig.bones, R = rig.rest;
    function put(key, angle, axis) {
      var b = B[key], r = R[key];
      if (!b || !r) return;
      q.setFromAxisAngle(axis || AX, angle);
      b.quaternion.copy(r).premultiply(q);
    }
    if (k === 'sit') {
      put('legL', -1.32); put('legR', -1.32);
      put('kneeL', 1.28); put('kneeR', 1.28);
      put('ankL', 0.25); put('ankR', 0.25);
      put('armL', -0.35); put('armR', -0.35);
      inst.group.position.y = -0.30;
    } else if (k === 'lie' || k === 'prone') {
      /* 몸 전체를 눕히므로(그룹 회전) 팔다리는 곧게 편다 */
      put('legL', 0.02); put('legR', 0.02);
      put('kneeL', 0.02); put('kneeR', 0.02);
      put('armL', 0.06); put('armR', 0.06);
    } else if (k === 'wave') {
      /* 오른손을 머리 위로 들고 손목을 흔든다 */
      put('armR', 0, AX);
      if (B.armR && R.armR) {
        q.setFromAxisAngle(AZ, 1.42); q2.setFromAxisAngle(AX, -0.12 + Math.sin(t * 8) * 0.10);
        q.multiply(q2); B.armR.quaternion.copy(R.armR).premultiply(q);
      }
      if (B.elbR && R.elbR) { q.setFromAxisAngle(AZ, 0.28 + Math.sin(t * 8) * 0.18); B.elbR.quaternion.copy(R.elbR).premultiply(q); }
      put('armL', 0);
      inst.group.position.y = 0;
    } else if (k === 'cheer') {
      if (B.armL && R.armL) { q.setFromAxisAngle(AZ, -1.45); B.armL.quaternion.copy(R.armL).premultiply(q); }
      if (B.armR && R.armR) { q.setFromAxisAngle(AZ, 1.45); B.armR.quaternion.copy(R.armR).premultiply(q); }
      put('elbL', 0); put('elbR', 0);
      inst.group.position.y = Math.abs(Math.sin(t * 5)) * 0.06;
    }
  }

  function instance(src, THREE) {
    var g = cloneRig(src, THREE);
    /* clone 은 스킨·재질을 공유한다 — SkinnedMesh 는 관절을 새로 묶어야 움직인다 */
    var mixer = new THREE.AnimationMixer(g);
    var actions = {};
    (src.clips || []).forEach(function (c) { actions[c.name] = mixer.clipAction(c); });
    var rig = makeRig(g, THREE);
    var step = rig ? makeStepper(rig, THREE, actions) : null;
    var inst = {
      group: g, mixer: mixer, actions: actions, cur: null, rig: rig,
      play: function (name, fade) {
        var a = actions[name];
        if (!a || this.cur === a) return;
        var prev = this.cur;
        a.reset();
        a.setLoop(THREE.LoopRepeat, Infinity);
        a.enabled = true;
        a.setEffectiveWeight(1);
        a.fadeIn(fade == null ? 0.18 : fade).play();
        if (prev) prev.fadeOut(fade == null ? 0.18 : fade);
        this.cur = a;
      },
      once: function (name, fade) {
        var a = actions[name];
        if (!a) return;
        a.reset();
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
        a.setEffectiveWeight(1);
        a.fadeIn(0.08).play();
        if (this.cur) this.cur.fadeOut(0.12);
        this.cur = a;
      },
      update: function (dt) {
        mixer.update(dt || 0);
        /* 클립이 다 팔·다리를 썼으면 위상에 맞춰 절차 스윙을 얹는다 */
        if (step) { try { step(dt || 0); } catch (e) { step = null; } }
        /* 31차 — 제스처(앉기·눕기·엎드리기·손흔들기·만세)는 클립 위에 얹는다 */
        if (this.poseKind) { try { applyPose(this, dt || 0); } catch (e) { } }
      },
      /* 31차 — 제스처 포즈 지정(null 이면 기본) */
      pose: function (kind) {
        var k = kind || null;
        if (this.poseKind === k) return;
        this.poseKind = k; this.poseT = 0;
        if (!k) { this.group.rotation.x = 0; this.group.rotation.z = 0; this.group.position.y = 0; }
        if (k === 'lie') { this.group.rotation.x = -Math.PI / 2; this.group.position.y = 0.16; }
        else if (k === 'prone') { this.group.rotation.x = Math.PI / 2; this.group.position.y = 0.16; }
        else { this.group.rotation.x = 0; this.group.position.y = 0; }
      },
      poseInfo: function () { return { kind: this.poseKind || null, t: +(this.poseT || 0).toFixed(2), groupX: +this.group.rotation.x.toFixed(3), y: +this.group.position.y.toFixed(3) }; },
      /* 24차 — 착용한 옷 색을 GLB 부위 재질에 반영 */
      tintMats: function (part, hex) {
        var list = src.partMats && src.partMats[part];
        if (!list || !list.length) return 0;
        var col = null;
        try { col = new THREE.Color(hex); } catch (e) { return 0; }
        var n = 0;
        list.forEach(function (m) {
          try {
            var base = m.userData.partBase == null ? 0x7C4FA8 : m.userData.partBase;
            var b3 = new THREE.Color(base);
            var lum = 0.299 * b3.r + 0.587 * b3.g + 0.114 * b3.b;
            var k = Math.min(1.3, Math.max(0.7, lum / 0.42));
            m.color.setRGB(col.r * k, col.g * k, col.b * k);
            m.needsUpdate = true; n++;
          } catch (e) { }
        });
        return n;
      },
      /* 24차 — 선택한 머리색을 GLB 머리카락 재질에 반영(변신 모델 포함) */
      setHairColor: function (hex) {
        var col = null;
        try { col = new THREE.Color(hex); } catch (e) { return 0; }
        var n = 0, seen = {};
        /* 26차 — 이 인스턴스의 메시를 직접 훑어 머리카락 재질을 모두 물들인다.
           (모델을 복제할 때 생긴 재질 사본까지 빠짐없이 반영) */
        function tint(m) {
          if (!m || !m.color || seen[m.uuid]) return;
          if (!(m.userData && m.userData.hair)) return;
          seen[m.uuid] = 1;
          try {
            var base = m.userData.hairBase == null ? 0x7E4C38 : m.userData.hairBase;
            var b3 = new THREE.Color(base);
            var lum = 0.299 * b3.r + 0.587 * b3.g + 0.114 * b3.b;
            var k = Math.min(1.25, Math.max(0.75, lum / 0.32));
            m.color.setRGB(col.r * k, col.g * k, col.b * k);
            m.needsUpdate = true; n++;
          } catch (e) { }
        }
        try {
          g.traverse(function (o) {
            if (!o.isMesh && !o.isSkinnedMesh) return;
            if (Array.isArray(o.material)) o.material.forEach(tint); else tint(o.material);
          });
        } catch (e) { }
        /* 혹시 메시에 붙지 않은 원본 재질이 남아 있으면 함께 */
        (src.hairMats || []).forEach(tint);
        return n;
      },
      /* 27차 — 메타몽 모드: 머리색·옷 색 덮어쓰기를 원래 색으로 되돌린다 */
      resetTints: function () {
        var n = 0, seen = {};
        function reset(m) {
          if (!m || !m.color || seen[m.uuid]) return;
          seen[m.uuid] = 1;
          var u = m.userData || {};
          var base = (u.partBase != null) ? u.partBase : (u.hairBase != null ? u.hairBase : null);
          if (base == null) return;
          m.color.setHex(base); m.needsUpdate = true; n++;
        }
        try {
          g.traverse(function (o) {
            if (!o.isMesh && !o.isSkinnedMesh) return;
            if (Array.isArray(o.material)) o.material.forEach(reset); else reset(o.material);
          });
        } catch (e) { }
        (src.hairMats || []).forEach(reset);
        Object.keys(src.partMats || {}).forEach(function (k) { (src.partMats[k] || []).forEach(reset); });
        return n;
      },
      /* 검증용 — 지금 관절 각도(도) */
      rigInfo: function () {
        if (!rig) return null;
        var out = { phase: +rig.ph.toFixed(2), clips: {} };
        ['Idle', 'Walk', 'Run'].forEach(function (n) { var a = actions[n]; out.clips[n] = a && a.isRunning() ? +a.getEffectiveWeight().toFixed(2) : 0; });
        /* 손바닥이 어디를 보는지 — 손목 뼈의 월드 회전에 기본 손바닥 법선(+Z)을 적용해
           모델 좌표계로 되돌린 값. 왼손은 +X(몸 안쪽), 오른손은 -X 면 손바닥이 허벅지 쪽. */
        ['wristL', 'wristR'].forEach(function (k) {
          var b = rig.bones[k]; if (!b) return;
          var n = new THREE.Vector3(0, 0, 1).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()));
          n.applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()).invert());
          out.palm = out.palm || {};
          out.palm[k] = [+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)];
        });
        var keys = ['armL', 'armR', 'legL', 'legR', 'kneeL', 'kneeR']; var d = {};
        keys.forEach(function (k) {
          var b = rig.bones[k], r = rig.rest[k];
          if (!b || !r) return;
          var rel = r.clone().invert().multiply(b.quaternion);
          d[k] = +(2 * Math.acos(Math.min(1, Math.abs(rel.w))) * 180 / Math.PI).toFixed(1);
        });
        out.deg = d; return out;
      },
      dispose: function () {
        /* 형상(geometry)은 원본과 공유하므로 지우지 않고, 화면에서만 뗀다 */
        try { if (this.group.parent) this.group.parent.remove(this.group); } catch (e) { }
      }
    };
    return inst;
  }

  return { load: load, instance: instance, staticRig: staticRig, bakeSkinned: bakeSkinned, parse: parseGLB, build: build };
})();
