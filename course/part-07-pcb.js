import { conceptLesson, part } from "./helpers.js";

function withViaTransitionLab(lesson) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            { kind: "paragraph", text: block.body },
            {
              kind: "lab",
              id: "via-transition-3d",
              title: "신호 비아와 리턴 비아의 층 전환",
            },
          ],
        }
      : block),
  };
}

const lessons = [
  conceptLesson({
    id: "pcb-materials",
    title: "PCB는 부품 사이의 재료 시스템이다",
    summary: "동박·유전체·솔더마스크·표면처리의 전기·열·제조 특성을 익힌다.",
    duration: 24,
    tags: ["FR-4", "재료"],
    question: "PCB를 단순한 연결판으로 보면 왜 고주파·전력·신뢰성 문제를 예측하기 어려울까?",
    answer: "구리와 유전체의 두께·손실·열팽창·표면 거칠기가 회로의 임피던스, 손실, 열, 수명을 직접 결정하기 때문이다.",
    intuition: "같은 도로 선형도 포장 재료와 지반이 다르면 마찰, 진동, 수명이 달라지는 것과 같다.",
    principle: "유전체 상수는 장 저장과 전파속도, 손실탄젠트는 유전체 손실, 구리 저항과 표피효과는 도체 손실을 만든다.",
    formula: "v_p≈c/√ε_eff, 파장 λ=v_p/f. 표피깊이 δ=√(2ρ/ωμ)는 주파수가 오를수록 감소한다.",
    pcb: "FR-4는 단일 고정 ε_r 재료가 아니며 수지 함량과 주파수에 따라 달라진다. Dk/Df, Tg, CTI, 동박 프로파일을 목적에 맞게 본다.",
    measure: "제조사 스택업의 실제 코어·프리프레그 두께와 Dk를 받아 임피던스 계산 조건이 완성품 공차를 반영하는지 확인한다.",
    failure: "온라인 계산기의 기본 FR-4 값만 사용하면 실제 임피던스와 지연이 어긋나고, 열 사이클에서 비아 신뢰성 문제를 놓칠 수 있다.",
    checkpoint: "Dk, Df, Tg, CTI가 각각 어떤 설계 위험과 연결되는지 한 문장씩 설명할 수 있는가?",
  }),
  conceptLesson({
    id: "stackup-reference",
    title: "스택업과 기준면",
    summary: "층 순서와 평면 결합이 임피던스·귀환·차폐·PDN을 동시에 좌우함을 이해한다.",
    duration: 27,
    tags: ["스택업", "기준면"],
    diagram: "assets/diagrams/pcb-stackup.svg",
    question: "같은 4층 보드라도 층 간격과 신호층 위치가 바뀌면 성능이 왜 크게 달라질까?",
    answer: "신호와 기준면 사이 거리가 장의 분포, 루프 인덕턴스, 임피던스, 층간 결합을 바꾸기 때문이다.",
    intuition: "왕복 차선을 가까이 붙이면 바깥으로 퍼지는 영향이 줄고 경로가 명확해지는 것과 같다.",
    principle: "연속 기준면은 귀환 경로와 이미지 전류를 제공한다. 가까운 전원-접지 평면은 분포 커패시턴스를 늘리고 고주파 PDN 인덕턴스를 줄인다.",
    formula: "정확한 Z₀는 필드 솔버가 필요하지만 폭 w, 유전체 높이 h, 두께 t, ε_r가 핵심 변수다. 일반적으로 w/h가 커지면 Z₀는 낮아진다.",
    pcb: "신호층 옆에 끊기지 않은 GND를 두고 민감 신호와 스위칭 노드의 장이 어느 유전체 공간에 놓이는지 스택업에서 확인한다.",
    measure: "제조 임피던스 쿠폰을 TDR로 측정하고 목표 Z₀, 실제 폭·두께, Dk 역산값을 기록한다.",
    failure: "층 수만 정한 뒤 배선을 시작하고 나중에 스택업을 맞추면 선폭·비아·평면 분할이 모두 재작업 대상이 된다.",
    checkpoint: "6층 보드에 고속 신호, 전원, GND를 배치할 때 각 신호층의 기준면을 명시할 수 있는가?",
  }),
  withViaTransitionLab(conceptLesson({
    id: "vias-discontinuities",
    title: "비아와 불연속",
    summary: "비아의 기생 L/C, 리턴 전환, 스텁과 안티패드가 신호·전원에 미치는 영향을 본다.",
    duration: 26,
    tags: ["비아", "불연속"],
    diagram: "assets/diagrams/via-transition.svg",
    question: "비아는 단순한 수직 도선이 아니라 왜 작은 3차원 회로로 다뤄야 할까?",
    answer: "배럴 인덕턴스, 패드·평면 커패시턴스, 사용하지 않는 스텁, 기준면 전환이 동시에 존재하기 때문이다.",
    intuition: "평평한 고속도로가 수직 램프와 넓은 톨게이트를 통과하며 폭과 주변 구조가 갑자기 바뀌는 상황이다.",
    principle: "국소 임피던스가 달라지면 파가 일부 반사되고 귀환 경로가 멀어지면 공통모드 성분이 증가한다.",
    formula: "작은 불연속도 전기적 길이가 커질수록 영향이 커진다. 스텁의 1/4파장 공진은 대략 f≈v_p/(4l_stub)에서 강해진다.",
    pcb: "고속 신호 비아 수를 줄이고 리턴 비아를 붙이며, 긴 스텁은 백드릴·블라인드 비아를 검토한다. 안티패드는 임피던스와 제조 공차를 함께 본다.",
    measure: "TDR에서 비아 구간의 임피던스 봉우리·골과 지속시간을 보고, VNA 삽입손실의 공진 노치를 확인한다.",
    failure: "신호 비아만 최적화하고 기준면 전환을 무시하거나, 너무 작은 안티패드로 제조 여유를 잃으면 다른 문제가 생긴다.",
    checkpoint: "L1→L8 관통비아가 L1→L3 신호에 쓰일 때 남는 스텁과 완화 방법을 설명할 수 있는가?",
  })),
  conceptLesson({
    id: "placement-routing",
    title: "배치는 전류 경로의 설계다",
    summary: "기능 블록, 에너지 루프, 민감도에 따라 배치하고 그 뒤에 라우팅한다.",
    duration: 28,
    tags: ["배치", "라우팅"],
    question: "좋은 배치가 나쁜 라우팅보다 먼저 중요한 이유는 무엇일까?",
    answer: "부품 사이 거리와 방향이 고 di/dt 루프, 민감 노드 면적, 귀환 경로를 사실상 결정해 이후 배선으로 되돌리기 어렵기 때문이다.",
    intuition: "주방 동선이 잘못된 집은 통로를 예쁘게 그어도 매번 먼 거리를 왕복해야 한다.",
    principle: "에너지와 정보 흐름을 따라 기능 블록을 놓고, 소스-스위치-저장소의 고주파 루프를 최소화하며 공격원과 피해원을 분리한다.",
    formula: "루프 유도전압은 V=L_loop·di/dt, 커패시티브 주입전류는 I=C_mutual·dv/dt이므로 배치는 L_loop와 C_mutual을 줄이는 문제다.",
    pcb: "커넥터 보호→필터→수신기 순서를 물리적으로 지키고, 디커플링 C는 핀-비아-면의 전체 루프가 짧게 배치한다.",
    measure: "레이아웃 리뷰에서 각 핵심 전류 루프를 닫힌 화살표로 그리고 면적, 층 전환, 공통 경로를 체크한다.",
    failure: "회로도 기능 블록만 따라 배치하고 실제 귀환을 표시하지 않으면 아날로그/디지털 구역 분리가 오히려 긴 리턴 우회를 만든다.",
    checkpoint: "벅 컨버터의 입력 고 di/dt 루프와 출력 리플 루프를 구분해 어떤 부품을 가장 가깝게 둘지 말할 수 있는가?",
  }),
  conceptLesson({
    id: "dft-manufacturing",
    title: "제조·조립·테스트를 위한 설계",
    summary: "DFM/DFA/DFT 제약을 회로 성능과 함께 초기에 반영한다.",
    duration: 23,
    tags: ["DFM", "DFT", "조립"],
    question: "전기적으로 완벽한 PCB가 생산과 검증에서 실패할 수 있는 이유는 무엇일까?",
    answer: "공정 공차, 솔더 인쇄·리플로, 검사 접근성, 패널·픽앤플레이스 제약을 만족하지 못할 수 있기 때문이다.",
    intuition: "설계도상 맞는 부품도 조립 도구가 접근할 수 없거나 치수가 공정 능력보다 작으면 실제로 만들 수 없다.",
    principle: "수율은 명목 치수보다 분포와 공정창에 의해 정해진다. 테스트 포인트는 결함을 관측·격리할 수 있게 회로의 제어가능성과 관측가능성을 높인다.",
    formula: "공차 스택은 worst-case 합 또는 통계적 RSS로 평가하되 안전·끼워맞춤 경계는 보수적 방법을 쓴다.",
    pcb: "솔더마스크 댐, 애시드 트랩, 패드 열불균형, fiducial, tooling hole, 테스트 패드 간격과 프로브 방향을 제조 규칙과 맞춘다.",
    measure: "Gerber/ODB++, 드릴, BOM, 좌표 파일을 별도 뷰어로 교차 확인하고 첫 보드에서 테스트 포인트 접근성을 실제 프로브로 검증한다.",
    failure: "DRC 통과를 제조 가능 보증으로 오해하면 특정 업체의 최소 annular ring, via-in-pad 충전, 부품 방향 규칙에서 실패한다.",
    checkpoint: "전원 레일과 고속 버스에 어떤 테스트 접근점을 남겨야 결함 격리가 쉬워지는지 제안할 수 있는가?",
  }),
];

export const part07 = part(7, "pcb", "PCB 구조와 설계", "회로도를 제조 가능한 장 구조로 바꾼다", lessons, "lime");
