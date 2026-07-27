const COLORS = Object.freeze({
  background: 0xf7f8fb,
  copper: 0xb86b23,
  plane: 0x718096,
  dielectric: 0xdbeafe,
  blue: 0x2563eb,
  amber: 0xd97706,
  cyan: 0x0891b2,
  red: 0xdc2626,
  green: 0x16845b,
});

export function disposeObject(object) {
  object?.traverse?.((child) => {
    child.geometry?.dispose?.();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      material?.map?.dispose?.();
      material?.dispose?.();
    }
  });
  object?.clear?.();
}

export function addBox(THREE, parent, {
  size,
  position = [0, 0, 0],
  color = COLORS.copper,
  opacity = 1,
  name = "",
}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    new THREE.MeshStandardMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      roughness: 0.72,
      metalness: color === COLORS.copper || color === COLORS.plane ? 0.16 : 0.02,
      side: THREE.DoubleSide,
    }),
  );
  mesh.position.set(...position);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

export function addCylinder(THREE, parent, {
  radius,
  height,
  position = [0, 0, 0],
  color = COLORS.copper,
  opacity = 1,
  name = "",
}) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 24),
    new THREE.MeshStandardMaterial({
      color,
      transparent: opacity < 1,
      opacity,
      roughness: 0.62,
      metalness: 0.18,
    }),
  );
  mesh.position.set(...position);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

export function addLine(THREE, parent, points, color, { dashed = false } = {}) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  const Material = dashed ? THREE.LineDashedMaterial : THREE.LineBasicMaterial;
  const line = new THREE.Line(
    geometry,
    new Material({
      color,
      ...(dashed ? { dashSize: 0.65, gapSize: 0.38 } : {}),
    }),
  );
  if (dashed) line.computeLineDistances();
  parent.add(line);
  return line;
}

export function addArrow(
  THREE,
  parent,
  { origin, direction, length, color = COLORS.blue },
) {
  const vector = new THREE.Vector3(...direction).normalize();
  const arrow = new THREE.ArrowHelper(
    vector,
    new THREE.Vector3(...origin),
    length,
    color,
    Math.min(length * 0.28, 2.2),
    Math.min(length * 0.16, 1.2),
  );
  parent.add(arrow);
  return arrow;
}

export async function buildLearningScene({
  shell,
  model,
  rootName,
  groupNames,
  populate,
  loadThree,
}) {
  if (shell.kind !== "three-d") return { update() {}, dispose() {} };
  const THREE = await loadThree();
  const root = new THREE.Group();
  root.name = rootName;
  const groups = Object.fromEntries(
    Object.entries(groupNames).map(([key, name]) => {
      const group = new THREE.Group();
      group.name = name;
      root.add(group);
      return [key, group];
    }),
  );
  const previousBackground = shell.scene.background;
  const learningBackground = new THREE.Color(COLORS.background);
  shell.scene.background = learningBackground;
  const hemisphere = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 2.2);
  const directional = new THREE.DirectionalLight(0xffffff, 2.7);
  directional.position.set(18, 26, 20);
  const added = [hemisphere, directional, root];
  shell.scene.add(...added);
  let active = true;

  const update = (nextModel) => {
    if (!active) return;
    for (const group of Object.values(groups)) disposeObject(group);
    populate({ THREE, groups, model: nextModel, colors: COLORS });
    shell.renderOnce();
  };
  update(model);

  return {
    update,
    dispose() {
      if (!active) return;
      active = false;
      for (const object of added) object.removeFromParent();
      disposeObject(root);
      for (const group of Object.values(groups)) group.clear();
      if (shell.scene.background === learningBackground) {
        shell.scene.background = previousBackground;
      }
      shell.renderOnce();
    },
  };
}

export { COLORS as spatialColors };
