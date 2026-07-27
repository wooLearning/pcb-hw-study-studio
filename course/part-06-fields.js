import { conceptLesson, part } from "./helpers.js";

function withReturnPathComparison(lesson) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            { kind: "paragraph", text: block.body },
            {
              kind: "lab",
              id: "return-path-3d",
              title: "연속 기준면과 분할된 기준면 비교",
            },
          ],
        }
      : block),
  };
}

function withFieldEnergyLab(lesson) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            { kind: "paragraph", text: block.body },
            {
              kind: "lab",
              id: "field-energy-3d",
              title: "E×H와 유전체를 통한 에너지 전달",
            },
          ],
        }
      : block),
  };
}

const lessons = [
  conceptLesson({
    id: "electric-field",
    title: "전기장과 전위",
    summary: "전압을 공간의 전위차로 보고 도체·유전체·커패시턴스를 연결한다.",
    duration: 26,
    tags: ["전기장", "전위"],
    diagram: "assets/diagrams/field-energy.svg",
    question: "회로도의 두 노드 사이 전압은 실제 공간에서 무엇을 만들어 내는가?",
    answer: "도체 표면의 전하 분포가 공간에 전기장을 만들고, 그 선적분이 두 점 사이 전위차가 된다.",
    intuition: "지형의 높이 기울기가 물체를 움직이는 방향을 정하듯 전위의 공간 기울기가 양전하에 작용하는 힘을 정한다.",
    principle: "E=-∇V이며 도체 내부는 정전평형에서 등전위다. 유전체는 분극되어 장 에너지를 저장하고 경계 조건에 따라 장이 집중된다.",
    formula: "F=qE, V_b-V_a=-∫_a^b E·dl, D=εE. 평행판 근사 C=εA/d는 프린징을 무시한 결과다.",
    pcb: "인접 구리 사이 전압차와 면적·간격이 기생 C를 만든다. 날카로운 모서리와 작은 간격은 전기장을 집중시켜 절연 스트레스를 높인다.",
    measure: "직접 E를 재기보다 구조와 전압으로 C를 추정하고, 알려진 소스 임피던스에서 결합된 과도전류를 측정한다.",
    failure: "전압을 도체 안에만 갇힌 양으로 생각하면 커패시티브 크로스토크, 실드 결합, ESD의 공간 경로를 설명하지 못한다.",
    checkpoint: "두 트레이스의 겹치는 면적을 늘리고 간격을 줄일 때 전기장 결합과 커패시턴스가 어떻게 변하는가?",
  }),
  conceptLesson({
    id: "magnetic-field",
    title: "전류와 자기장",
    summary: "전류 루프, 자속, 인덕턴스가 배선 구조에서 생기는 과정을 이해한다.",
    duration: 26,
    tags: ["자기장", "인덕턴스"],
    question: "트레이스 한 가닥의 인덕턴스보다 전류 루프의 인덕턴스라고 말해야 정확한 이유는 무엇일까?",
    answer: "자기장은 나가는 전류와 돌아오는 전류가 만드는 전체 루프 주변에 형성되며 저장 자속이 경로 기하에 달려 있기 때문이다.",
    intuition: "서로 반대 방향의 가까운 흐름은 멀리서 효과가 상쇄되고, 멀리 떨어지면 그 사이 넓은 공간에 영향이 퍼진다.",
    principle: "전류가 자기장을 만들고 H의 폐곡선 적분은 포획 전류와 연결된다. 인덕턴스는 주어진 전류가 만드는 자속연계의 비다.",
    formula: "∮H·dl=I_enclosed, B=μH, λ=LI. 루프 면적이 커질수록 자속연계와 외부 결합이 보통 증가한다.",
    pcb: "전원-접지 비아를 붙이고 신호 아래 연속 기준면을 유지하면 루프가 작아져 기생 L, 바운스, 방사가 줄어든다.",
    measure: "근접 자기장 프로브로 스위칭 루프 주변을 스캔해 강한 위치와 방향을 찾고 회로도상의 전류 경로와 대조한다.",
    failure: "GND 트레이스를 무조건 굵게 하는 것만으로 고주파 임피던스를 해결했다고 생각하면 루프 면적과 비아 인덕턴스를 놓친다.",
    checkpoint: "같은 길이의 신호와 귀환 경로 간격을 절반으로 줄이면 루프 인덕턴스와 방사 경향이 왜 낮아지는지 설명할 수 있는가?",
  }),
  conceptLesson({
    id: "induction-displacement",
    title: "시간변화 장과 유도",
    summary: "패러데이 유도와 변위전류로 L·C·방사를 하나의 장 법칙에 연결한다.",
    duration: 28,
    tags: ["전자유도", "변위전류"],
    question: "절연체를 사이에 둔 커패시터 회로에서 전류가 끊기지 않는다고 말할 수 있는 이유는 무엇일까?",
    answer: "도전전류가 없는 유전체에서도 시간변화 전기장이 변위전류 항으로 자기장을 이어 주기 때문이다.",
    intuition: "막으로 분리된 두 물기둥에서 막이 움직이면 물이 통과하지 않아도 양쪽 흐름이 연속적으로 이어져 보인다.",
    principle: "변하는 자기장은 회전하는 전기장을, 변하는 전기장과 전류는 자기장을 만든다. 정적인 회로법칙이 고주파에서 장 방정식으로 확장된다.",
    formula: "∮E·dl=-dΦ_B/dt, ∮H·dl=I_cond+d/dt∫D·dA. 부호는 유도장이 원래 자속 변화에 반대함을 뜻한다.",
    pcb: "인덕티브 크로스토크는 상호자속, 커패시티브 크로스토크는 변위전류로 설명된다. 빠른 스위칭은 두 결합을 동시에 키운다.",
    measure: "공격선의 dv/dt와 di/dt를 각각 바꾸며 피해선의 펄스 극성·크기·폭 변화를 관찰해 지배 결합을 추정한다.",
    failure: "근접장 결합을 ‘안테나 방사’ 하나로 뭉뚱그리면 간격, 기준면, 소스 임피던스 중 무엇을 바꿔야 할지 판단하기 어렵다.",
    checkpoint: "패러데이 법칙과 변위전류가 각각 트랜스포머와 커패시터 동작을 어떻게 설명하는가?",
  }),
  withFieldEnergyLab(conceptLesson({
    id: "energy-flow",
    title: "에너지는 어디로 흐르는가",
    summary: "포인팅 벡터로 전력이 도체 내부가 아니라 주변 장을 통해 전달됨을 이해한다.",
    duration: 25,
    tags: ["포인팅벡터", "에너지"],
    question: "전력이 구리선 속 전자와 함께 이동한다고만 생각하면 무엇을 놓칠까?",
    answer: "실제 전자기 에너지 흐름은 E와 H가 존재하는 도체 주변 공간에 있고 도체는 그 경계와 손실을 정한다.",
    intuition: "파이프 금속 자체가 물을 나르는 것이 아니라 내부 공간과 압력장이 흐름을 안내하는 것처럼, 도체 쌍이 장을 안내한다.",
    principle: "포인팅 벡터 S=E×H는 단위면적당 순간 전력 흐름의 방향과 크기를 나타낸다. 부하에서는 장 에너지가 도체로 들어가 열이나 다른 형태로 변환된다.",
    formula: "S=E×H [W/m²], ∂u/∂t+∇·S=-J·E. 이는 장 에너지 변화, 공간 유출, 물질에 전달된 전력의 보존식이다.",
    pcb: "신호와 기준면 사이 유전체가 에너지 전송 공간이다. 기준면 슬롯은 이 경로를 우회시켜 임피던스와 방사를 동시에 악화시킨다.",
    measure: "직접 S를 보기 어렵지만 E/H 근접장 스캔, 전압·전류 동시 측정, S-parameter로 에너지 전달과 손실을 간접 확인한다.",
    failure: "신호 트레이스만 최적화하고 귀환면과 유전체 구조를 부차적으로 보면 전송선 임피던스와 EMC의 핵심 경로를 잃는다.",
    checkpoint: "마이크로스트립에서 전력이 주로 어느 공간을 통해 진행하며 기준면이 왜 필수인지 말할 수 있는가?",
  })),
  withReturnPathComparison(conceptLesson({
    id: "return-path",
    title: "귀환 전류는 임피던스를 따른다",
    summary: "저주파 저항 최소 경로와 고주파 인덕턴스 최소 경로의 차이를 이해한다.",
    duration: 28,
    tags: ["리턴패스", "기준면"],
    diagram: "assets/diagrams/return-path.svg",
    lab: "crosstalk",
    question: "고주파 귀환 전류가 최단거리 접지 연결보다 신호 바로 아래를 따라가는 이유는 무엇일까?",
    answer: "전체 루프 인덕턴스와 장 에너지를 최소화하는 경로가 신호에 가장 가까운 기준면 부분이기 때문이다.",
    intuition: "저주파에서는 넓은 도로의 통행료가 중요하지만 빠른 왕복에서는 출발지와 붙어 있는 짧은 회차로가 더 중요하다.",
    principle: "전류는 한 경로만 택하지 않고 어드미턴스에 따라 분포한다. 주파수가 높을수록 상호인덕턴스 효과가 귀환을 신호 아래에 집중시킨다.",
    formula: "Z_path=R+jωL. 낮은 ω에서는 R 차이가, 높은 ω에서는 L과 루프 기하가 분포를 지배한다.",
    pcb: "층 변경 시 신호 비아 옆에 기준면을 연결하는 리턴 비아를 둔다. 분할면·슬롯을 가로지르면 귀환이 우회하고 공통모드 전압이 생긴다.",
    measure: "근접장 프로브로 트레이스와 슬롯 주변을 비교하거나, 기준면 우회 전후의 수신단 오버슈트와 방사 변화를 측정한다.",
    failure: "‘접지는 어디든 0 V’라는 DC 관점으로 신호를 분할면 위에 라우팅하면 기능은 동작해도 EMC와 지터가 나빠질 수 있다.",
    checkpoint: "신호가 L1에서 L3로 비아 전환하고 기준면도 바뀔 때 귀환 전류가 건널 수 있는 구조를 그릴 수 있는가?",
  })),
];

export const part06 = part(6, "fields", "전자기학의 물리 그림", "전압·전류를 공간의 장과 에너지로 확장한다", lessons, "blue");
