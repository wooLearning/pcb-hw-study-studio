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

  let image = null;
  let errorState = null;
  let retry = null;
  let showImageError = null;
  let retryImage = null;
  let showImage = null;
  if (src) {
    image = documentRef.createElement("img");
    image.setAttribute("src", src);
    image.setAttribute("alt", alt);
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");

    errorState = documentRef.createElement("div");
    errorState.className = "three-d-fallback__error";
    errorState.setAttribute("role", "alert");
    errorState.setAttribute("aria-live", "polite");
    errorState.hidden = true;
    errorState.textContent = "정적 설명 이미지를 불러오지 못했습니다.";
    retry = documentRef.createElement("button");
    retry.className = "three-d-fallback__retry";
    retry.setAttribute("type", "button");
    retry.textContent = "이미지 다시 불러오기";
    errorState.append(retry);

    showImageError = () => {
      image.hidden = true;
      errorState.hidden = false;
    };
    showImage = () => {
      image.hidden = false;
      errorState.hidden = true;
    };
    retryImage = () => {
      showImage();
      image.removeAttribute?.("src");
      image.setAttribute("src", src);
    };
    image.addEventListener("error", showImageError);
    image.addEventListener("load", showImage);
    retry.addEventListener("click", retryImage);
    figure.append(image, errorState);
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
    setDescription(value) {
      if (disposed) return;
      detail.textContent = String(value ?? "");
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      image?.removeEventListener?.("error", showImageError);
      image?.removeEventListener?.("load", showImage);
      retry?.removeEventListener?.("click", retryImage);
      figure.remove();
    },
  };
}
