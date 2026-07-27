import { conceptLesson, part } from "./helpers.js";

function withProbeLoopLab(lesson) {
  return {
    ...lesson,
    blocks: lesson.blocks.map((block) => block.type === "principle"
      ? {
          ...block,
          segments: [
            { kind: "paragraph", text: block.body },
            {
              kind: "lab",
              id: "probe-loop-3d",
              title: "프로브 접지 루프와 유도 오차",
            },
          ],
        }
      : block),
  };
}

const lessons = [
  conceptLesson({
    id: "scope-chain",
    title: "오실로스코프 측정 사슬",
    summary: "DUT 노드부터 화면 숫자까지 모든 요소를 하나의 시스템으로 본다.",
    duration: 24,
    tags: ["오실로스코프", "측정사슬"],
    diagram: "assets/diagrams/scope-probe.svg",
    question: "스코프 화면의 파형이 DUT의 실제 전압과 정확히 같다고 가정하면 안 되는 이유는 무엇일까?",
    answer: "프로브 팁·접지·케이블·감쇠기·프론트엔드·ADC·디지털 처리 모두가 파형을 필터링하고 노이즈를 더하기 때문이다.",
    intuition: "카메라 사진은 렌즈, 셔터, 센서, 보정 알고리즘을 거친 결과이지 장면 그 자체가 아니다.",
    principle: "측정 시스템은 DUT를 부하하면서 자신의 전달함수를 적용한다. 정확도는 진폭뿐 아니라 위상, 시간, 잡음, 공통모드 한계를 포함한다.",
    formula: "측정값 X_m≈H_probe·H_scope·X_true+n. 서로 독립이고 단조로운 Gaussian형 응답이라는 거친 근사에서 t_r,total≈√(t_r,DUT²+t_r,probe²+t_r,scope²)이다. 수동 프로브의 복잡한 응답에는 제조사 시스템 사양을 우선한다.",
    pcb: "측정 패드는 신호와 가까운 저인덕턴스 ground 접점을 함께 제공해야 한다. 고밀도 보드에서는 전용 coax launch나 SMP 커넥터가 유리하다.",
    measure: "프로브 보상, 채널 deskew, 1 MΩ/50 Ω 입력, 감쇠비, 대역폭 제한을 확인하고 셋업 사진을 남긴다.",
    failure: "Auto scale과 자동 측정값만 믿으면 드문 글리치, 클리핑, 잘못된 기준선, alias를 놓친다.",
    checkpoint: "한 파형을 제시받았을 때 DUT-프로브-스코프-설정 중 확인해야 할 항목을 순서대로 말할 수 있는가?",
  }),
  conceptLesson({
    id: "bandwidth-sampling",
    title: "대역폭·샘플링·메모리 깊이",
    summary: "아날로그 대역폭과 샘플률, 관측 시간의 서로 다른 역할을 구분한다.",
    duration: 26,
    tags: ["대역폭", "샘플링"],
    question: "5 GS/s 스코프가 항상 1 GHz 파형을 정확히 측정하는 것은 왜 아닐까?",
    answer: "샘플 전에 아날로그 프론트엔드가 신호를 통과시켜야 하고 충분한 SNR·유효비트·시간축 샘플 수가 필요하기 때문이다.",
    intuition: "사진을 자주 찍어도 렌즈가 흐리면 세부가 보이지 않고, 좋은 렌즈라도 저장 공간이 작으면 긴 사건을 놓친다.",
    principle: "대역폭은 통과 가능한 아날로그 성분, 샘플률은 시간 이산화, 메모리는 샘플률을 유지할 관측 길이를 정한다.",
    formula: "Nyquist는 f_s>2f_max의 최소 조건일 뿐 파형 형태에는 보통 더 많은 점이 필요하다. record time=memory depth/sample rate.",
    pcb: "빠른 에지와 느린 전원 드롭이 함께 있는 부팅 문제는 높은 샘플률과 긴 기록시간의 절충이 필요하다.",
    measure: "시간범위를 늘릴 때 실제 sample rate가 떨어지는지 확인하고 동일 신호를 bandwidth limit on/off로 비교한다.",
    failure: "표시 보간으로 부드러운 파형을 실제 정보로 오해하거나, peak detect/segmented memory 설정을 기록하지 않으면 재현성이 없다.",
    checkpoint: "10 ms 동안 발생하는 5 ns 글리치를 잡기 위해 필요한 메모리와 트리거 전략을 대략 설계할 수 있는가?",
  }),
  withProbeLoopLab(conceptLesson({
    id: "probe-grounding",
    title: "프로브 접지와 안전",
    summary: "긴 접지 리드의 공진, 스코프 earth 기준, 차동 측정의 한계를 이해한다.",
    duration: 28,
    tags: ["프로빙", "안전"],
    lab: "probe-loading",
    question: "프로브의 긴 악어클립 접지가 실제 회로에 없던 링잉을 만드는 이유는 무엇일까?",
    answer: "리드 인덕턴스와 프로브 입력 C가 큰 루프 안테나이자 공진 회로를 형성하기 때문이다.",
    intuition: "온도 센서에 긴 금속 막대를 달면 센서 자체가 주변 열을 끌어와 측정 대상을 바꾸는 것과 같다.",
    principle: "측정 루프에 시간변화 자속이 결합하고 L_ground·C_probe가 공진한다. 벤치 스코프 채널 ground는 보호접지에 공통 연결되는 경우가 많다.",
    formula: "유도오차 v≈M di/dt 또는 -dΦ/dt, 공진 f≈1/(2π√(L_groundC_probe)). 루프 면적을 줄이는 것이 가장 직접적이다.",
    pcb: "spring ground, coax pigtail, embedded test connector를 신호 옆에 둔다. 고측·mains 측정은 적절한 CAT 등급 차동 프로브와 절차가 필요하다.",
    measure: "같은 노드를 긴 ground lead와 spring ground로 번갈아 측정해 링잉 차이를 보고 프로브 자체 오차를 확인한다.",
    failure: "접지 클립을 비접지 고측 노드에 연결하면 단락·감전·장비 손상이 생길 수 있다. 차동 프로브도 자동으로 절연되는 것은 아니므로 각 입력의 대지 공통모드·과도·주파수별 정격을 확인하고, 접지를 제거해 스코프를 임의로 띄우지 않는다.",
    checkpoint: "측정 전에 스코프 ground가 회로의 어느 점과 전기적으로 연결되는지 경로를 그릴 수 있는가?",
  })),
  conceptLesson({
    id: "sampling-fft",
    title: "트리거·에일리어싱·FFT",
    summary: "시간 기록이 스펙트럼으로 바뀌는 과정과 관측 함정을 익힌다.",
    duration: 28,
    tags: ["트리거", "FFT", "에일리어싱"],
    lab: "aliasing",
    question: "실제보다 낮은 주파수의 안정된 파형이 화면에 나타날 수 있는 이유는 무엇일까?",
    answer: "샘플링 주파수와 입력 성분의 차이가 같은 샘플열을 만들어 에일리어스로 접혀 보이기 때문이다.",
    intuition: "영화에서 바퀴가 뒤로 천천히 도는 것처럼 관측 간격이 실제 반복을 잘못 재구성한다.",
    principle: "트리거는 반복 사건을 정렬하고, FFT는 유한 기록을 윈도우로 잘라 주파수 bin에 투영한다. 비정수 주기는 누설을 만든다.",
    formula: "alias f_a=|f_in-kf_s| 중 Nyquist 대역에 들어오는 값. Δf=f_s/N=1/T_record이며 윈도우는 분해능과 누설을 절충한다.",
    pcb: "스위칭 전원 스퍼, 클록 고조파, 비동기 버스트를 분석할 때 time gating과 동작 모드 동기화가 원인 식별에 중요하다.",
    measure: "Lab에서 입력/샘플 주파수를 바꾸고 alias를 예측한 뒤, 실제 스코프에서 sample rate와 acquisition mode를 강제로 확인한다.",
    failure: "FFT 피크 진폭을 윈도우·RBW·스케일 보정 없이 정량 비교하거나 노이즈 플로어를 대역 적분 없이 RMS 노이즈로 읽으면 틀린다.",
    checkpoint: "70 MHz 신호를 100 MS/s로 샘플할 때 보이는 alias 주파수를 구하고 방지법을 말할 수 있는가?",
  }),
  conceptLesson({
    id: "noise-uncertainty",
    title: "노이즈·평균·불확도",
    summary: "무작위 노이즈와 체계 오차를 분리하고 측정 결과에 신뢰 범위를 붙인다.",
    duration: 25,
    tags: ["노이즈", "불확도"],
    question: "평균을 많이 하면 왜 어떤 오차는 줄고 어떤 오차는 그대로 남을까?",
    answer: "독립 무작위 성분은 상쇄되지만 오프셋·교정오차·프로브 부하 같은 체계 오차는 반복해도 같은 방향으로 남기 때문이다.",
    intuition: "흔들리는 저울 눈금은 여러 번 재면 평균이 맞아지지만 영점 자체가 틀리면 모든 측정이 함께 치우친다.",
    principle: "측정 불확도는 반복성, 분해능, 정확도 사양, 환경, 모델 불완전성을 포함한다. 대역폭을 줄이면 적분 노이즈가 줄지만 신호도 필터링된다.",
    formula: "서로 독립이고 같은 분산 σ²을 갖는 N개 표본 평균의 표준오차는 σ_mean=σ/√N이다. 평탄한 전력스펙트럼밀도의 백색잡음 RMS는 측정계의 등가 잡음 대역폭 ENBW의 제곱근에 비례한다. 상관잡음·드리프트·스퍼·계통오차에는 이 관계를 적용하지 않는다.",
    pcb: "µV 센스, 전류 션트, ADC 기준 측정에서는 Kelvin 배선, 차폐, 열기전력, 접지 루프가 ADC 비트수보다 중요할 수 있다.",
    measure: "평균값, 표준편차, peak-to-peak, 대역폭, 샘플 수를 함께 기록하고 shorted-input noise를 DUT noise와 비교한다.",
    failure: "peak-to-peak 노이즈 한 화면을 절대 사양처럼 쓰거나 평균 기능으로 드문 글리치를 지워 정상 판정하면 위험하다.",
    checkpoint: "반복 평균으로 줄일 수 있는 오차와 교정·배선 변경이 필요한 오차를 사례별로 구분할 수 있는가?",
  }),
];

export const part11 = part(11, "measurement", "오실로스코프와 계측", "측정기를 회로의 일부로 포함해 본다", lessons, "cyan");
