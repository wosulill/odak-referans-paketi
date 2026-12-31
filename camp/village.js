const canvas = r.domElement,
  workers = [],
  jobs = [],
  removed = new Set(data.cut || []);
let moving = -1,
  drag = null,
  last = 0;
const notice = (s) => (hint.textContent = s);
function cancelAction() {
  clearPreview();
  moving = selected = -1;
  hint.replaceChildren();
}
function exists(i) {
  return !removed.has(i);
}
function valid(x, z) {
  return (
    x > river(z) + 3.4 &&
    x < 16 &&
    Math.abs(z) < 14 &&
    Math.hypot(x, z) > 2.65 &&
    trees.every(([a, b], i) => !exists(i) || Math.hypot(x - a, z - b) > 1.9) &&
    data.list.every(
      ([, a, b], i) =>
        moving === i || Math.abs(x - a) > 2.1 || Math.abs(z - b) > 2.1,
    )
  );
}
// Half-metre grid, stopping at the edge of the work site.
function route(pos, x, z, radius) {
  const queue = [[Math.round(pos.x * 2), Math.round(pos.z * 2), null]],
    seen = new Set();
  for (let j = 0; j < queue.length; j++) {
    let node = queue[j],
      [u, v] = node,
      a = u / 2,
      b = v / 2;
    if (Math.hypot(a - x, b - z) <= radius) {
      let path = [];
      while (node[2]) {
        path.push([node[0] / 2, node[1] / 2]);
        node = node[2];
      }
      return path;
    }
    for (let [du, dv] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      let m = u + du,
        n = v + dv,
        k = m * 100 + n,
        X = m / 2,
        Z = n / 2;
      if (seen.has(k)) continue;
      seen.add(k);
      if (
        X < river(Z) + 1.7 ||
        X > 18 ||
        Math.abs(Z) > 16 ||
        Math.hypot(X, Z) < 0.95 ||
        data.list.some(
          ([, i, l]) => Math.abs(i - X) < 1.19 && Math.abs(l - Z) < 1.19,
        ) ||
        trees.some(
          ([i, l], id) => exists(id) && Math.hypot(i - X, l - Z) < 0.29,
        )
      )
        continue;
      queue.push([m, n, node]);
    }
  }
}
function assign(job) {
  const { x, z } = job;
  for (let w of workers
    .filter((w) => !w.job)
    .sort((a, b) => dist(a) - dist(b))) {
    let path = route(w.g.position, x, z, job.tree != null ? 1 : 1.65);
    if (path) {
      Object.assign(w, { job, path, wait: 0 });
      jobs.push(job);
      return true;
    }
  }
  function dist(w) {
    return Math.hypot(w.g.position.x - x, w.g.position.z - z);
  }
  notice("Boşta ve buraya ulaşabilen bir yerleşimci yok");
  return false;
}
function reroute() {
  const paths = workers.map(({ job, g }) =>
    job ? route(g.position, job.x, job.z, job.tree != null ? 1 : 1.65) : [],
  );
  if (paths.some((p) => !p)) return false;
  workers.forEach((w, i) => (w.path = paths[i]));
  return true;
}
function buildAt(i) {
  const [, x, z] = data.list[i],
    g = buildings[i];
  g.children.forEach((o, j) => (o.visible = !j));
  if (!assign({ x, z, i, t: 0 })) return false;
  return true;
}
function initVillage() {
  removed.forEach((i) => scene.remove(trees[i].model));
  folk.forEach((g, i) => {
    g.position.set(1.5 * Math.sin(i * 2.1), 0.05, 1.5 * Math.cos(i * 2.1));
    let axe = group(g, 0.22, 0.14, 0.5);
    part(axe, wood, 0, 0.28, 0, 0.07, 0.66, 0.07);
    part(axe, 0xc4d1ce, 0, 0.61, 0.05, 0.12, 0.2, 0.32);
    axe.visible = false;
    workers.push({ g, axe, path: [], wait: i * 0.6 });
  });
  data.pending ??= [];
  data.chopping ??= [];
  for (let i of [...data.pending])
    if (!buildAt(i)) {
      data.pending = data.pending.filter((n) => n !== i);
      buildings[i].children.forEach((o) => (o.visible = true));
    }
  resumeCuts();
  refreshGrass();
  notice("Haritayı sürükle · Ağaca veya yapıya dokun");
}
function resumeCuts() {
  for (let tree of data.chopping) {
    if (!exists(tree) || jobs.some((j) => j.tree === tree)) continue;
    let [x, z] = trees[tree];
    assign({ tree, x, z, t: 0 });
  }
}
function tick(ms) {
  let dt = Math.min(0.25, (ms - last) / 1000);
  last = ms;
  for (let w of workers) {
    let { g, axe, path, job } = w,
      p = g.position;
    axe.visible = false;
    if (path.length) {
      let [x, z] = path.at(-1),
        d = Math.hypot(x - p.x, z - p.z),
        f = Math.min(1, (dt * 2.4) / (d || 1));
      g.rotation.y = Math.atan2(x - p.x, z - p.z);
      p.x += (x - p.x) * f;
      p.z += (z - p.z) * f;
      p.y = 0.06 + 0.055 * Math.abs(Math.sin(ms * 0.012));
      if (d < 0.02 || f === 1) path.pop();
      continue;
    }
    p.y = 0.05;
    if (!job) {
      if ((w.wait -= dt) > 0) continue;
      let homes = data.list.filter(
        ([n], i) => n <= 1 && !data.pending.includes(i),
      );
      let home =
        homes.length && Math.random() < 0.48
          ? homes[Math.floor(Math.random() * homes.length)]
          : null;
      w.path =
        (home
          ? route(p, home[1], home[2] + 1.35, 0.65)
          : route(p, Math.random() * 9 - 2, Math.random() * 11 - 5.5, 0.6)) ||
        [];
      w.wait = 1 + Math.random() * 3;
      continue;
    }
    let { tree, i, x, z } = job,
      t = (job.t += dt);
    g.rotation.y = Math.atan2(x - p.x, z - p.z);
    axe.visible = true;
    const farming = i != null && data.list[i][0] === 2;
    axe.rotation.x =
      (farming ? 1.35 : 0.7) + Math.sin(t * (farming ? 6 : 11)) * 0.94;
    axe.scale.y = farming ? 1.65 : 1;
    g.rotation.x = farming ? 0.24 + 0.22 * Math.sin(t * 6) : 0;
    if (tree != null) {
      let model = trees[tree].model;
      model.rotation.z = t < 1.65 ? 0.047 * Math.sin(t * 11) : -(t - 1.65) * 3;
      if (t < 2.15) continue;
      scene.remove(model);
      removed.add(tree);
      data.cut = [...removed];
      data.chopping = data.chopping.filter((id) => id !== tree);
    } else {
      let parts = buildings[i].children;
      parts.forEach(
        (o, j) => (o.visible = j === 0 || t >= 1 + (5 * j) / parts.length),
      );
      if (t < 6) continue;
      data.pending = data.pending.filter((n) => n !== i);
    }
    jobs.splice(jobs.indexOf(job), 1);
    g.rotation.x = 0;
    w.job = null;
    w.wait = 1;
    axe.visible = false;
    save();
    if (
      selected < 0 &&
      moving < 0 &&
      !shop.classList.contains("open") &&
      !hint.children.length
    )
      notice(
        tree != null
          ? "Ağaç kaldırıldı"
          : names[data.list[i][0]] + " tamamlandı",
      );
  }
}
function point(e) {
  let ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    cam,
  );
  return [
    ray,
    ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), 0),
      new T.Vector3(),
    ),
  ];
}
canvas.onpointerdown = (e) => {
  if (!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, p: point(e)[1] };
};
canvas.onpointercancel = () => (drag = null);
canvas.onpointermove = (e) => {
  if (ghost && e.isPrimary) {
    preview(point(e)[1]);
    return;
  }
  if (!drag || !e.isPrimary) return;
  if (!drag.pan && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6)
    return;
  drag.pan = true;
  let [, p] = point(e);
  cam.position.x = T.MathUtils.clamp(cam.position.x + drag.p.x - p.x, 1, 25);
  cam.position.z = T.MathUtils.clamp(cam.position.z + drag.p.z - p.z, 13, 41);
  cam.updateMatrixWorld();
};
function action(label, fn) {
  let b = document.createElement("button");
  b.textContent = label;
  b.className = "gold";
  b.onclick = fn;
  hint.append(b);
}
canvas.onpointerup = (e) => {
  if (!drag || !e.isPrimary) return;
  let { pan } = drag;
  drag = null;
  if (pan) return;
  let [ray, { x, z }] = point(e);
  if (moving >= 0 || selected >= 0) {
    preview({ x, z });
    if (e.pointerType === "mouse" && !confirmPlacement.disabled)
      commitPreview();
    return;
  }
  inspect(ray);
};
function commitPreview() {
  if (!ghost) return;
  const { x, z } = ghost.position;
  if (!preview({ x, z })) return;
  if (moving >= 0) {
    let i = moving;
    let old = data.list[i].slice();
    data.list[i].splice(1, 2, x, z);
    if (!reroute()) {
      data.list[i] = old;
      statusLabel.textContent = "Yol kapanıyor";
      tint(false);
      return;
    }
    buildings[i].position.set(x, 0, z);
    moving = -1;
    notice("Yapı taşındı");
  } else {
    if (money() < prices[selected]) return;
    let item = [selected, x, z],
      i = data.list.length;
    data.list.push(item);
    place(item);
    if (!reroute() || !buildAt(i)) {
      data.list.pop();
      let failed = buildings.pop();
      scene.remove(failed);
      if (item[0] === 4) mills.pop();
      statusLabel.textContent = "İşçi veya yol yok";
      tint(false);
      return;
    }
    data.pending.push(i);
    selected = -1;
    notice("Temel hazır · Yerleşimci yola çıktı");
  }
  clearPreview();
  refreshGrass();
  save();
  update();
}
function inspect(ray) {
  shop.classList.remove("open");
  let hit = ray.intersectObjects(
    [...buildings, ...trees.filter((_, i) => exists(i)).map((t) => t.model)],
    true,
  )[0]?.object;
  if (!hit) {
    notice("Haritayı sürükle · Ağaca veya yapıya dokun");
    return;
  }
  while (hit.parent !== scene) hit = hit.parent;
  let i = buildings.indexOf(hit);
  if (i >= 0) {
    if (data.pending.includes(i)) {
      notice("İnşaat sürüyor");
      return;
    }
    notice(names[data.list[i][0]] + " ");
    action("Taşı", () => {
      moving = i;
      beginPreview(data.list[i][0]);
      action("Vazgeç", () => {
        cancelAction();
        notice("Taşıma iptal edildi");
      });
    });
    action("Kaldır", () => removeBuilding(i));
  } else {
    let tree = trees.findIndex((t) => t.model === hit),
      [a, b] = trees[tree];
    if (jobs.some((j) => j.tree === tree)) {
      notice("Kesim sürüyor");
      return;
    }
    notice("");
    action("Ağacı kes", () => {
      if (assign({ tree, x: a, z: b, t: 0 })) {
        data.chopping.push(tree);
        save();
        notice("Oduncu yola çıktı");
      }
    });
  }
}
let ghost, statusLabel, confirmPlacement;
setInterval(() => {
  if (ghost) preview(ghost.position);
}, 300);
const shade = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.65,
  depthWrite: false,
});
function refreshGrass() {
  for (const blade of grass) {
    const { x, z } = blade.position;
    blade.visible = !data.list.some(
      ([, a, b]) => Math.abs(a - x) < 1.03 && Math.abs(b - z) < 1.03,
    );
  }
}
function clearPreview() {
  if (ghost) scene.remove(ghost);
  ghost = null;
}
function beginPreview(n) {
  place([n, 0, 0]);
  ghost = buildings.pop();
  if (n === 4) mills.pop();
  ghost.traverse((o) => {
    if (o.isMesh) {
      o.material = shade;
      o.castShadow = false;
    }
  });
  notice("");
  statusLabel = document.createElement("span");
  hint.append(statusLabel);
  action("Yerleştir", commitPreview);
  confirmPlacement = hint.lastChild;
  preview(
    moving >= 0
      ? buildings[moving].position
      : point({ clientX: innerWidth / 2, clientY: innerHeight / 2 })[1],
  );
}
function tint(ok) {
  shade.color.set(ok ? 0x42ff87 : 0xff3535);
  statusLabel.style.color = ok ? "#99ffbd" : "#ffaaa0";
  confirmPlacement.disabled = !ok;
  confirmPlacement.style.opacity = ok ? 1 : 0.45;
}
function preview({ x, z }) {
  ghost.position.set(x, 0.09, z);
  let reason = !valid(x, z)
    ? "Alan uygun değil"
    : workers.some(
          ({ g }) =>
            Math.abs(g.position.x - x) < 1.2 &&
            Math.abs(g.position.z - z) < 1.2,
        )
      ? "Köylü var"
      : "";
  if (!reason) {
    const list = data.list;
    data.list = list.filter((_, i) => i !== moving).concat([[selected, x, z]]);
    try {
      if (
        workers.some(
          ({ job, g }) =>
            job &&
            !route(g.position, job.x, job.z, job.tree != null ? 1 : 1.65),
        )
      )
        reason = "Yol kapanıyor";
      else if (
        moving < 0 &&
        !workers.some(({ job, g }) => !job && route(g.position, x, z, 1.65))
      )
        reason = "İşçi veya yol yok";
    } finally {
      data.list = list;
    }
  }
  statusLabel.textContent = reason || "Alan uygun";
  tint(!reason);
  return !reason;
}
function removeBuilding(i) {
  const n = data.list[i][0],
    refund = Math.floor(prices[n] / 2);
  if (
    !confirm(
      names[n] +
        " kaldırılsın mı? Bedelin yarısı aşağı yuvarlanarak " +
        refund +
        " emek iade edilecek. Bu işlem geri alınamaz.",
    )
  )
    return;
  const [model] = buildings.splice(i, 1);
  scene.remove(model);
  if (n === 4)
    mills.splice(
      mills.findIndex((m) => m.parent === model),
      1,
    );
  data.list.splice(i, 1);
  data.spent = (data.spent || 0) + prices[n] - refund;
  data.pending = data.pending.map((k) => (k > i ? k - 1 : k));
  for (const job of jobs) if (job.i > i) job.i--;
  refreshGrass();
  save();
  update();
  notice(refund + " emek iade edildi");
}
