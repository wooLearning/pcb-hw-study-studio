let fallbackSequence = 0;

function requireContainer(container) {
  if (!container || typeof container.replaceChildren !== "function") {
    throw new TypeError("renderStaticFallback requires a DOM container");
  }
}

export function renderStaticFallback(container, {
  src = "",
  alt = "3D 학습 장면의 정적 설명",
  explanation = "현재 환경에서는 3D 장면 대신 같은 개념을 설명하는 정적 자료를 표시합니다.",
} = {}) {
  requireContainer(container);

  const documentRef = container.ownerDocument ?? globalThis.document;
  if (!documentRef?.createElement) {
    throw new TypeError("renderStaticFallback requires a document");
  }

  const sequence = ++fallbackSequence;
  const explanationId = `three-d-fallback-explanation-${sequence}`;
  const figure = documentRef.createElement("figure");
  figure.className = "three-d-fallback";
  figure.setAttribute("role", "group");
  figure.setAttribute("aria-describedby", explanationId);

  if (src) {
    const image = documentRef.createElement("img");
    image.setAttribute("src", src);
    image.setAttribute("alt", alt);
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");
    figure.append(image);
  } else {
    const placeholder = documentRef.createElement("div");
    placeholder.className = "three-d-fallback__placeholder";
    placeholder.setAttribute("role", "img");
    placeholder.setAttribute("aria-label", alt);
    placeholder.textContent = "3D 장면을 표시할 수 없습니다.";
    figure.append(placeholder);
  }

  const caption = documentRef.createElement("figcaption");
  const heading = documentRef.createElement("strong");
  heading.className = "three-d-fallback__title";
  heading.textContent = alt;
  const detail = documentRef.createElement("p");
  detail.className = "three-d-fallback__explanation";
  detail.setAttribute("id", explanationId);
  detail.textContent = explanation;
  caption.append(heading, detail);
  figure.append(caption);
  container.replaceChildren(figure);

  let disposed = false;
  return {
    kind: "fallback",
    element: figure,
    dispose() {
      if (disposed) return;
      disposed = true;
      figure.remove();
    },
  };
}
