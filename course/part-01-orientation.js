import { conceptLesson, part } from "./helpers.js";

const BIPM_SI_BROCHURE = {
  title: "BIPM SI Brochure",
  url: "https://www.bipm.org/en/si-brochure-9",
  kind: "international-standard",
};
const BIPM_SI = {
  title: "BIPM The SI",
  url: "https://www.bipm.org/en/measurement-units",
  kind: "international-standard",
};
const TI_LOGIC_DATASHEETS = {
  title: "TI Understanding and Interpreting Standard-Logic Data Sheets Rev C",
  url: "https://www.ti.com/lit/an/szza036c/szza036c.pdf",
  kind: "manufacturer-application-note",
};
const ADI_TYPICAL = {
  title: "Analog Devices Typically Testing “Typical”",
  url: "https://www.analog.com/en/resources/technical-articles/typically-testing-typical-in-a-typical-manner.html",
  kind: "manufacturer-technical-article",
};
const MIT_CIRCUITS = {
  title: "MIT OCW 6.002 Circuits and Electronics",
  url: "https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/",
  kind: "university-open-course",
};
const MIT_SIGNALS = {
  title: "MIT Unified Engineering Signals and Systems",
  url: "https://ocw.mit.edu/courses/16-01-unified-engineering-i-ii-iii-iv-fall-2005-spring-2006/pages/signals-systems/",
  kind: "university-open-course",
};
const TEK_SCOPES = {
  title: "Tektronix Evaluating Oscilloscopes",
  url: "https://www.tek.com/en/documents/primer/evaluating-oscilloscopes",
  kind: "manufacturer-primer",
};

const paragraph = (text, extra = {}) => ({ kind: "paragraph", text, ...extra });
const bullets = (items) => ({ kind: "bullets", items });
const equation = (expression, label) => ({ kind: "equation", expression, label });
const withVisibleBody = (body, segments) => [
  paragraph(body),
  ...segments.filter((segment) =>
    !(segment.kind === "paragraph" && segment.text === body)),
];
const narrative = (body, ...texts) => ({
  body,
  segments: withVisibleBody(body, texts.map((text) => paragraph(text))),
});
const formulaBlock = ({ body, expression, label, conditions, notes }) => ({
  body,
  conditions,
  segments: withVisibleBody(body, [
    equation(expression, label),
    ...(conditions.length > 0
      ? [bullets(conditions.map((condition) => `성립 조건 — ${condition}`))]
      : []),
    ...notes.map((text) => paragraph(text)),
  ]),
});
const pcbBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});
const measurementBlock = (body, { connection, settings, observation, uncertainty }) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(connection, { measurementRole: "connection" }),
    paragraph(settings, { measurementRole: "settings" }),
    paragraph(observation, { measurementRole: "observation" }),
    paragraph(uncertainty, { measurementRole: "uncertainty" }),
  ]),
});
const failureBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});
const checkpointBlock = (body, { concept, calculation, judgment }) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(`개념 — ${concept}`),
    paragraph(`계산 — ${calculation}`),
    paragraph(`판단 — ${judgment}`),
  ]),
});

const lessons = [
  conceptLesson({
    id: "study-map",
    title: "전하에서 제품까지: 전체 지도",
    summary: "회로·장·PCB·계측·검증을 하나의 원인과 결과 사슬로 연결한다.",
    duration: 16,
    tags: ["학습지도", "시스템"],
    diagram: "assets/diagrams/concept-map.svg",
    learningObjectives: [
      "회로도·PCB 구조·전자기장·계측 결과를 같은 에너지 전달 과정의 서로 다른 표현으로 연결한다.",
      "관측한 증상에서 소스·경로·부하·귀환 경로를 분리해 첫 가설을 세운다.",
      "집중정수 모델과 공간 구조 모델 가운데 어떤 설명 층위가 필요한지 고른다.",
      "전압·전류의 기준 방향을 정하고 순간 전력과 누적 에너지를 계산한다.",
    ],
    sources: [MIT_CIRCUITS, TEK_SCOPES],
    question: narrative(
      "회로이론, 전자기학, PCB, EMC, 계측은 왜 따로 배워도 결국 한 보드에서 다시 만날까?",
      "회로도에서 한 줄로 그린 전원망이 실제 보드에서는 패키지 핀, 비아, 평면, 커패시터와 귀환 경로를 지난다. 어느 표현도 틀리지 않지만, 각각 생략하는 정보가 다르다.",
    ),
    answer: narrative(
      "전하와 에너지의 이동을 서로 다른 크기와 시간 척도에서 설명하는 언어가 다를 뿐, 관찰하는 대상은 하나의 물리 시스템이다.",
      "저주파 DC 동작은 노드 전압과 가지 전류만으로 잘 보인다. 에지가 빨라지면 배선의 위치, 기준면과 전파 시간까지 모델에 들어와야 한다.",
    ),
    intuition: narrative(
      "회로도는 도시의 노선도, PCB는 실제 지형, 전자기장은 차량이 움직이는 공간, 오실로스코프는 교통 카메라에 가깝다. 어느 한 장만 보면 전체 원인을 놓친다.",
      "노선도만 보고 정체를 설명할 수 없듯, 회로도만으로 비아 스텁이나 끊긴 기준면의 영향을 찾기는 어렵다. 반대로 지형만 보고 목적지를 모르면 관찰 지점을 고르기 어렵다.",
    ),
    principle: narrative(
      "소스가 에너지를 공급하고, 전기장과 자기장이 구조를 따라 에너지를 운반하며, 부하는 이를 저장하거나 소모한다. 검증은 의도한 전달과 원치 않은 결합을 분리해 확인하는 일이다.",
      "좋은 모델은 모든 세부를 담는 모델이 아니라 현재 질문에 답할 만큼만 복잡한 모델이다. 계산값 옆에는 기준 방향, 경계조건, 생략한 효과를 함께 남겨야 다른 사람이 같은 결론을 재현할 수 있다.",
    ),
    formula: formulaBlock({
      body: "모든 장을 관통하는 출발점은 순간 전력 p(t)=v(t)i(t)와 에너지 E(t₁,t₂)=∫[t₁,t₂]p(t)dt이다.",
      expression: "p(t) = v(t)i(t),   E(t₁,t₂) = ∫[t₁,t₂] p(t) dt",
      label: "순간 전력과 전달 에너지",
      conditions: [
        "v(t)와 i(t)는 같은 단자쌍에 대해 일관된 극성과 전류 방향을 사용한다.",
        "수동 부호 규약에서는 전류가 전압의 +단자로 들어올 때 p>0을 흡수 전력으로 정의한다.",
        "단자 모델이 충분하지 않은 빠른 공간 분포 문제에서는 장의 에너지 흐름까지 포함해 해석한다.",
      ],
      notes: [
        "v의 단위는 V, i는 A, p는 W=J/s, 시간 적분한 E는 J이다. 여기서 E는 전기장 기호가 아니라 에너지이므로 문맥과 단위를 함께 적는다.",
        "이 식 자체는 순간 단자 전력의 정의이지만, 한 점의 측정값만으로 보드 전체 손실과 저장 에너지를 모두 찾을 수 있다는 뜻은 아니다.",
      ],
    }),
    pcb: pcbBlock(
      "회로도의 한 선은 실제 보드에서 트레이스, 비아, 기준면, 커넥터와 귀환 경로로 구현된다. 이 구조가 기생 R·L·C와 전파 지연을 만든다.",
      [
        "전원 커넥터에서 부하 IC까지 공급 경로와 귀환 경로를 서로 다른 색으로 표시한다.",
        "신호가 층을 바꾸는 비아마다 가까운 귀환 전류 전이 경로가 있는지 확인한다.",
        "회로도의 단일 GND 심벌이 실제 보드에서 어떤 평면·목·케이블로 이어지는지 추적한다.",
        "디커플링 커패시터의 핀-패드-비아 루프가 부하 핀 가까이 닫히는지 본다.",
      ],
    ),
    measure: measurementBlock(
      "보드의 한 전원 레일을 정해 소스→배선→부하→귀환 경로를 색으로 표시하고, 각 지점에서 예상 전압·전류·대역폭을 적어본다.",
      {
        connection: "연결: 전원이 꺼진 상태에서 전원 입구, 부하 핀, 가까운 기준면의 테스트 포인트를 찾고 스코프 프로브는 신호와 바로 인접한 귀환점 사이에 연결한다.",
        settings: "설정: 먼저 DMM 전압 모드로 DC 동작점을 확인한 뒤 스코프는 10× 프로브, DC 결합, 예상 리플보다 넓은 수직 범위와 충분한 시간축으로 시작한다.",
        observation: "관찰: 소스와 부하의 DC 차이, 스위칭 순간의 드롭, 링잉 주파수와 회복 시간을 기록해 에너지 전달 사슬의 어느 구간에서 변화가 생기는지 비교한다.",
        uncertainty: "오차: 프로브 접지 루프, 입력 커패시턴스, 채널 간 지연과 테스트 포인트 자체의 기생성분이 파형을 바꿀 수 있으므로 연결 사진과 계측기 조건을 함께 남긴다.",
      },
    ),
    failure: failureBlock(
      "증상만 보고 부품을 바꾸면 원인이 전원, 신호 무결성, 펌웨어, 측정 오류 중 무엇인지 분리되지 않는다. 모델과 관측 지점을 먼저 세워야 한다.",
      [
        "회로도 값만 바꾸고 실제 귀환 경로와 배치 변화는 기록하지 않는다.",
        "측정 기준점을 적지 않아 서로 다른 두 전압을 같은 값처럼 비교한다.",
        "시뮬레이션과 실측의 조건이 다른데도 모델 자체가 틀렸다고 단정한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "LED가 간헐적으로 깜박일 때 회로, 장, PCB, 계측의 관점에서 각각 한 가지 가설을 세운다.",
      {
        concept: "소스·경로·부하·귀환 경로가 왜 하나의 닫힌 시스템인지 설명하라.",
        calculation: "부하에서 3.3 V, 80 mA를 측정했다면 흡수 전력과 10 ms 동안 받은 에너지를 구하라.",
        judgment: "LED 깜박임이 전원 드롭인지 신호 오류인지 나누기 위한 첫 두 관측 지점을 고르고 이유를 말하라.",
      },
    ),
  }),
  conceptLesson({
    id: "units-dimensions",
    title: "단위와 차원: 계산의 안전벨트",
    summary: "SI 단위와 차원 분석으로 공식, 데이터시트, 측정값의 오류를 빠르게 잡는다.",
    duration: 18,
    tags: ["SI단위", "차원분석"],
    learningObjectives: [
      "SI 기본 단위와 접두어를 사용해 전기량을 일관된 단위로 변환한다.",
      "수식 양변의 차원을 비교해 잘못된 공식과 단위 입력을 찾아낸다.",
      "R·C·L 조합의 결과 단위를 전개해 시간·주파수·임피던스의 의미를 판별한다.",
      "측정기 배율과 화면 단위를 실제 신호 단위로 환산한다.",
    ],
    sources: [BIPM_SI_BROCHURE, BIPM_SI],
    safety: [
      "프로브 감쇠나 DMM 기능을 바꿀 때 리드가 전류 단자에 남아 있지 않은지 확인하고, 정격을 모르는 활성 회로에는 연결하지 않는다.",
    ],
    question: narrative(
      "숫자 계산은 맞는데 결과가 1,000배 틀리는 가장 흔한 이유는 무엇일까?",
      "m·µ·n 같은 접두어를 숫자에서 떼어 놓거나 mil과 mm를 섞으면 계산 절차가 완벽해도 결과는 틀린다. 단위는 입력 검증의 일부다.",
    ),
    answer: narrative(
      "m·µ·n 같은 접두어와 V/A/Ω/F/H/s의 차원을 계산 과정에서 떼어냈기 때문이다.",
      "숫자를 SI 단위로 먼저 정규화하고 마지막에 읽기 좋은 접두어로 되돌리면 자릿수 실수를 줄일 수 있다. 중간 결과에는 단위를 생략하지 않는다.",
    ),
    intuition: narrative(
      "단위는 숫자 뒤의 장식이 아니라 물리량의 종류다. 10이라는 값만으로는 10 V인지 10 ns인지 알 수 없고 설계 판단도 불가능하다.",
      "차원 분석은 계산의 문법 검사기와 비슷하다. 문법이 맞다고 내용까지 참인 것은 아니지만, 문법이 틀리면 공식은 확실히 잘못되었다.",
    ),
    principle: narrative(
      "같은 차원의 항만 더할 수 있고, 등식 양변의 차원은 같아야 한다. 이 규칙은 기억이 불확실한 공식도 스스로 검산하게 해 준다.",
      "단위 기호는 대소문자를 구분한다. m은 10⁻³, M은 10⁶이고, s는 초, S는 지멘스다. 계산표와 도면에 단위를 한 번만 적어 열 전체에 암묵적으로 적용하는 관행도 변환 시 오류를 만들기 쉽다.",
    ),
    formula: formulaBlock({
      body: "V=A·Ω, C=A·s, F=C/V, H=V·s/A이며 RC의 차원은 Ω·F=s가 된다.",
      expression: "[RC] = (V/A)(C/V) = C/A = s",
      label: "RC 시간상수의 차원 검산",
      conditions: [
        "모든 수치는 같은 단위계로 변환한 뒤 곱하고 나눈다.",
        "R과 C가 주파수·전압·온도에 따라 변하지 않는 집중정수로 근사될 때 RC가 단일 시간상수를 나타낸다.",
      ],
      notes: [
        "R은 Ω, C는 F, τ=RC는 s다. 이상적인 단일극 RC에서 차원이 맞는다는 사실은 필요한 조건이지, 회로가 실제로 단일극이라는 충분조건은 아니다.",
        "기생 저항·인덕턴스와 분포 효과가 커지면 한 개의 RC 값만으로 상승시간이나 대역폭을 정밀하게 예측할 수 없다.",
      ],
    }),
    pcb: pcbBlock(
      "PCB 도면의 mil과 mm, 동박 oz와 µm, 데이터시트의 pF와 nF를 섞으면 임피던스·클리어런스·필터 코너가 크게 틀어진다.",
      [
        "제조 도면의 선폭·간격·드릴 단위가 mm인지 mil인지 제목란과 숫자 범위로 이중 확인한다.",
        "스택업의 동박 무게를 실제 완성 동박 두께로 환산할 때 도금 증가분과 제조사 공차를 함께 적는다.",
        "부품 BOM의 100 nF와 회로도 속 0.1 µF가 같은 값인지 자동 검사와 사람이 각각 확인한다.",
        "시간축 ns/div, 주파수 MHz, 전파 지연 ps/mm를 한 계산에서 섞을 때 먼저 s와 m로 정규화한다.",
      ],
    ),
    measure: measurementBlock(
      "오실로스코프 시간축 10 ns/div와 100 MHz 주기의 관계를 계산하고, 프로브 감쇠 10× 설정이 기기와 실제 프로브에서 일치하는지 확인한다.",
      {
        connection: "연결: 스코프 보정 출력과 바로 옆 접지 단자에 10× 프로브 팁과 짧은 접지 연결을 붙여 알려진 기준 파형을 측정한다.",
        settings: "설정: 채널 프로브 배율을 실제 10×와 일치시키고 DC 결합, 1 V/div, 100 µs/div 부근에서 시작한 뒤 보정 신호에 맞게 조정한다.",
        observation: "관찰: 화면의 V/div와 s/div로 진폭·주기를 직접 읽고 자동 측정값과 비교한 다음 V, mV, s, µs 접두어를 포함해 기록한다.",
        uncertainty: "오차: 채널 배율 불일치, 프로브 보정 상태, 샘플 간격과 눈금 판독 오차를 별도로 적고 반올림 자릿수는 가장 큰 불확도에 맞춘다.",
      },
    ),
    failure: failureBlock(
      "1 nF를 1 µF로 입력하거나 50 mil을 50 mm로 해석하는 실수는 시뮬레이션이 정상적으로 실행돼도 결과를 무의미하게 만든다.",
      [
        "µ 문자를 입력하기 어려워 u를 썼는데 후속 도구가 이를 단위로 인식하지 못한다.",
        "데이터시트 그래프의 축이 로그 척도임을 놓쳐 눈금 사이 값을 선형 보간한다.",
        "계산기 결과의 자릿수를 그대로 보고 부품 공차보다 훨씬 많은 유효숫자를 보고한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "10 kΩ과 100 nF의 시간상수와 단일극 코너 주파수를 단위까지 전개한다.",
      {
        concept: "차원이 같은 항만 더할 수 있다는 원칙을 전압·전력 예로 설명하라.",
        calculation: "10 kΩ×100 nF를 SI 단위로 바꾸어 τ와 f_c=1/(2πτ)를 구하라.",
        judgment: "측정된 코너가 계산값보다 15% 낮을 때 단위 입력, 공차, 프로브 부하 중 무엇부터 확인할지 순서를 정하라.",
      },
    ),
  }),
  conceptLesson({
    id: "scale-intuition",
    title: "크기 감각과 근사",
    summary: "정밀 계산 전에 자릿수, 경계값, 지배 항을 판단하는 습관을 만든다.",
    duration: 17,
    tags: ["근사", "자릿수"],
    learningObjectives: [
      "계산 전 상한·하한과 자릿수를 세워 결과의 타당성을 빠르게 검사한다.",
      "무차원 비율을 만들어 지배 항과 생략 가능한 항을 구분한다.",
      "선형화와 1차 근사의 조건을 쓰고 생략 오차가 판단을 바꾸는지 평가한다.",
      "부품 공차와 측정 불확도에 맞는 유효숫자로 결과를 보고한다.",
    ],
    sources: [MIT_CIRCUITS, BIPM_SI_BROCHURE],
    question: narrative(
      "왜 숙련자는 계산기를 누르기 전에 답의 범위를 먼저 말할 수 있을까?",
      "정밀한 숫자를 모르는 단계에도 보존 법칙, 정격, 큰 항과 작은 항의 비율로 결과가 있을 수 있는 범위를 좁힐 수 있다.",
    ),
    answer: narrative(
      "현상을 지배하는 항과 무시 가능한 항을 골라 자릿수 수준의 물리적 상한·하한을 잡기 때문이다.",
      "근사는 숫자를 대충 쓰는 일이 아니다. 어떤 항을 왜 버렸는지, 그 항이 최대 얼마의 오차를 만들 수 있는지 밝히는 축약 모델이다.",
    ),
    intuition: narrative(
      "지도에서 서울과 부산 거리를 먼저 보고 골목 길이를 더하듯, 큰 항을 먼저 잡으면 작은 오차가 결론을 바꾸는지 알 수 있다.",
      "0.1% 저항을 써도 온도 드리프트가 2%라면 소수점 넷째 자리 계산은 판단에 보탬이 되지 않는다. 정밀도는 가장 약한 가정이 정한다.",
    ),
    principle: narrative(
      "무차원 비율이 0.1보다 충분히 작거나 10보다 충분히 크면 1차 근사가 유용한 경우가 많다. 경계 근처에서는 생략한 항이 결론을 바꿀 수 있다.",
      "‘충분히 작다’는 보편 상수가 아니다. 허용 오차가 1%인 설계와 20%인 초기 추정은 서로 다른 근사 범위를 갖는다.",
    ),
    formula: formulaBlock({
      body: "1/(1+x)≈1-x는 |x|≪1일 때의 1차 근사이며 다음 생략항 x²가 대략적인 오차 크기를 알려 준다.",
      expression: "1/(1+x) = 1 - x + x² - … ≈ 1 - x",
      label: "작은 변수에 대한 1차 근사",
      conditions: [
        "|x|<1인 수렴 영역 안에 있고 요구 오차에 비해 x² 이상의 항이 충분히 작다.",
        "분모 1+x가 0에 가까워지지 않으며 x는 같은 차원의 두 양을 나눈 무차원 비율이다.",
      ],
      notes: [
        "x는 무차원이고 결과도 무차원이다. |x|=0.1이면 버린 첫 항 x²가 0.01 규모라서 약 1%급 추정에 적합하지만 정밀 설계에는 부족할 수 있다.",
        "전압비를 dB로 근사할 때도 로그 선형화 범위를 벗어나면 정확식으로 돌아가야 한다. 자릿수 판단은 정확식을 대체하지 않는다.",
      ],
    }),
    pcb: pcbBlock(
      "1 cm 트레이스의 편도 지연은 약 59–75 ps이므로 100 ps 에지에서는 t_pd/t_r≈0.59–0.75다. 이는 1/6 선별 기준보다 커 전송선 검토가 필요한 전기적으로 긴 구조다. 저주파에서는 같은 길이를 짧은 도선으로 볼 수 있다.",
      [
        "트레이스 길이를 전파 지연으로 바꾸어 에지 시간과의 비 t_pd/t_r를 먼저 구한다.",
        "기생 인덕턴스 전압 L·di/dt와 허용 전원 바운스를 자릿수 수준으로 비교한다.",
        "디커플링 후보의 명목 C보다 실제 바이어스 조건 C와 연결 인덕턴스가 지배적인지 확인한다.",
        "열 계산에서는 패키지 정격보다 실제 구리 면적·주변 온도·동시 발열 소자의 크기 순서를 먼저 본다.",
      ],
    ),
    measure: measurementBlock(
      "측정 전 예상 DC 값, 허용 오차, 최대 리플을 적고 실제 값이 범위를 벗어날 때만 원인 탐색을 시작한다.",
      {
        connection: "연결: 관찰할 전원 레일과 가장 가까운 기준면에 프로브를 연결하고, 비교 지점 두 곳의 물리적 위치를 사진이나 보드 좌표로 남긴다.",
        settings: "설정: 예상 DC 값보다 약간 넓은 수직 범위와 관심 과도보다 긴 시간창을 고른 뒤 필요할 때만 대역폭 제한과 평균화를 켠다.",
        observation: "관찰: 측정 전 적어 둔 상한·하한 안에 DC, 리플, 과도 피크가 드는지 먼저 판정하고, 벗어난 값은 원시 파형과 함께 보존한다.",
        uncertainty: "오차: 부품 공차, 계측기 정확도, 프로브 부하와 반복 측정 산포를 합리적으로 묶어 결과 범위를 만들고 근사 오차와 측정 오차를 구분한다.",
      },
    ),
    failure: failureBlock(
      "소수점 여섯 자리의 시뮬레이션 결과를 믿으면서 부품 공차, 프로브 부하, 모델 유효 범위를 무시하면 가짜 정밀도가 생긴다.",
      [
        "한 항이 작다는 이유만으로 여러 작은 항의 누적 또는 공진 증폭을 무시한다.",
        "평균값만 맞으면 짧은 최대값도 안전하다고 판단해 펄스 정격을 넘긴다.",
        "경험식의 숫자만 옮기고 유전체, 형상, 주파수 범위를 기록하지 않는다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "1 V 신호의 5 mV 노이즈를 퍼센트와 자릿수로 추정하고 필요한 정밀도를 정한다.",
      {
        concept: "근사와 가짜 정밀도의 차이를 ‘생략항’과 ‘불확도’라는 말로 설명하라.",
        calculation: "x=0.05에서 1/(1+x)의 정확값과 1-x 근사값을 비교해 상대 오차를 구하라.",
        judgment: "저항 1%, 기준전압 0.5%, DMM 0.1%인 측정 결과를 몇 자리까지 보고할지 근거를 제시하라.",
      },
    ),
  }),
  conceptLesson({
    id: "reading-datasheets",
    title: "데이터시트는 조건문이다",
    summary: "전형값이 아니라 시험 조건, 보증 범위, 그래프의 축과 각주를 읽는다.",
    duration: 22,
    tags: ["데이터시트", "부품"],
    learningObjectives: [
      "최대정격·권장 동작조건·보증 전기특성·전형 그래프의 역할을 구분한다.",
      "사양값과 함께 온도·전원·부하·주파수·시험 회로 조건을 추출한다.",
      "최소·최대 보증값과 공차를 사용해 설계 여유를 계산한다.",
      "패키지·열·랜드 패턴 정보를 회로 사양과 PCB 구현에 연결한다.",
      "실제 보드 조건이 데이터시트 시험 조건과 다를 때 필요한 검증을 계획한다.",
    ],
    sources: [TI_LOGIC_DATASHEETS, ADI_TYPICAL],
    safety: [
      "활성 회로에서 입력 임계값이나 소비전류를 확인할 때 전원 정격과 전류 제한을 먼저 설정하고 최대정격을 시험 목표로 사용하지 않는다.",
    ],
    question: narrative(
      "데이터시트에 적힌 한 숫자를 그대로 설계값으로 쓰면 왜 위험할까?",
      "표의 숫자는 옆 열과 각주에 적힌 시험 조건을 떼면 뜻이 달라진다. 같은 부품도 온도, 전원, 출력 전류에 따라 지연과 임계값이 바뀐다.",
    ),
    answer: narrative(
      "모든 사양은 온도·전압·주파수·부하·측정 회로라는 조건 아래에서만 의미가 있기 때문이다.",
      "보증 최소·최대값은 설계 경계를 세우는 자료이고 typical은 대표 경향을 이해하는 자료다. typical이 곧 양산 보증값은 아니다.",
    ),
    intuition: narrative(
      "부품 사양은 성격표가 아니라 특정 코스에서 측정한 기록이다. 코스가 달라지면 기록도 달라진다.",
      "선수의 최고 기록만 보고 모든 날 같은 성적을 기대하지 않듯, 전형값 하나로 온도와 공정 모서리를 덮을 수 없다.",
    ),
    principle: narrative(
      "Absolute Maximum은 동작 보증점이 아니라 손상 경계이고, Recommended Operating Conditions와 Electrical Characteristics가 정상 설계 영역을 정의한다.",
      "사양을 읽을 때는 값, 단위, 최소/전형/최대, 시험 조건, 적용 온도 범위를 한 묶음으로 옮긴다. 그래프는 축 척도와 고정된 조건을 확인한 뒤 표의 보증 한계를 보완하는 용도로 쓴다.",
    ),
    formula: formulaBlock({
      body: "정적 잡음 여유의 한 예는 NM_H=V_OH(min)-V_IH(min), NM_L=V_IL(max)-V_OL(max)로 계산한다.",
      expression: "NM_H = V_OH(min) - V_IH(min),   NM_L = V_IL(max) - V_OL(max)",
      label: "보증 한계로 계산한 논리 잡음 여유",
      conditions: [
        "출력과 입력 사양이 서로 호환되는 논리 계열이며 각 사양의 V_CC, 온도와 출력 부하 조건을 만족한다.",
        "정적 DC 잡음 여유 계산이므로 빠른 과도, 링잉, 임계 구간 체류 시간과 타이밍 여유는 별도로 검토한다.",
      ],
      notes: [
        "모든 항의 단위는 V이고 결과 NM도 V다. min/max의 방향은 최악 조합에서 여유가 가장 작아지도록 고른다.",
        "서로 다른 조건에서 얻은 표의 한계를 무작정 조합하면 지나치게 보수적이거나 위험하게 낙관적인 경계가 될 수 있다.",
      ],
    }),
    pcb: pcbBlock(
      "패키지 열저항, 노출 패드, 권장 랜드 패턴, 디커플링 배치 예시는 회로 기호에 드러나지 않지만 보드 성능을 결정한다.",
      [
        "핀 기능표에서 전원·접지·노출 패드와 NC/DNC 지시를 회로도 심벌에 대조한다.",
        "권장 디커플링 값뿐 아니라 핀까지의 루프와 비아 배치를 제조사 예시와 비교한다.",
        "열 패드의 구리 면적·써멀 비아 조건이 데이터시트 열 성능 측정 보드와 얼마나 다른지 적는다.",
        "입출력 최대 전류와 패키지 총전류 제한을 동시에 확인해 여러 핀의 합산 부하를 검토한다.",
      ],
    ),
    measure: measurementBlock(
      "한 IC의 입력 임계값을 최소/최대 표에서 찾고 시험 조건을 기록한 뒤, 실제 보드 조건과 다른 항목을 표시한다.",
      {
        connection: "연결: 먼저 입력이 Schmitt인지 확인하고 데이터시트의 최대 입력 전이 시간 또는 최소 전이 속도 조건을 찾는다. 그다음 전류 제한 전원으로 IC를 구동하고 입력은 직렬저항을 거친 조정 가능한 소스에, 출력은 데이터시트와 같은 대표 부하에 연결한다.",
        settings: "설정: Schmitt 입력은 상승·하강 방향을 따로 시험한다. non-Schmitt 입력은 금지된 느린 스윕 대신 안정된 진폭 단계를 주되 각 단계 사이 전이는 데이터시트 한계를 만족시키고, V_CC·온도·부하를 고정한 채 공급전류도 동시에 감시한다.",
        observation: "관찰: 각 진폭 단계의 출력 high/low 상태와 공급전류를 기록한다. 한 샘플에서 관찰한 전환 전압은 V_IL(max)나 V_IH(min)의 보증값이 아니다. 보증 한계에서는 데이터시트가 약속한 출력 상태가 나오는지를 확인한다.",
        uncertainty: "오차: 입력 소스 정확도, 접지 전압차, 출력 부하 공차, 온도와 샘플 간 편차가 임계값에 미치는 영향을 적고 한 샘플 typical을 보증값으로 확대하지 않는다.",
      },
    ),
    failure: failureBlock(
      "Typical 그래프만 보고 양산 한계를 정하면 공정·온도 편차에서 실패한다. 최대정격을 정상 동작점처럼 쓰면 신뢰성이 급격히 낮아진다.",
      [
        "표의 값은 맞게 옮겼지만 V_CC와 출력 전류 조건을 빠뜨린다.",
        "그래프의 세로축이 로그 또는 정규화 값인데 절대 선형값으로 읽는다.",
        "패키지별 핀 배치와 열 성능 차이를 무시하고 다른 패키지 수치를 재사용한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "데이터시트에서 보증 사양과 참고용 전형 특성을 구분하고 각 값의 시험 조건을 설명한다.",
      {
        concept: "Absolute Maximum과 Recommended Operating Conditions가 왜 서로 다른지 설명하라.",
        calculation: "V_OH(min)=2.4 V, V_IH(min)=2.0 V, V_IL(max)=0.8 V, V_OL(max)=0.4 V일 때 두 잡음 여유를 구하라.",
        judgment: "전형 지연 5 ns만 있고 보증 최대값이 없을 때 양산 타이밍 예산을 어떻게 세울지 추가 자료와 시험 계획을 제시하라.",
      },
    ),
  }),
  conceptLesson({
    id: "model-boundaries",
    title: "모델의 경계와 계층",
    summary: "집중정수, 분포정수, 장 해석을 언제 바꿔야 하는지 판단한다.",
    duration: 20,
    tags: ["모델", "집중정수"],
    learningObjectives: [
      "관심 시간·주파수·공간 척도에 맞춰 집중정수와 분포정수 모델을 구분한다.",
      "배선 편도 지연과 신호 상승시간의 비로 전송선 검토 필요성을 선별한다.",
      "모델이 생략한 기생성분과 경계조건을 명시하고 결과의 적용 범위를 평가한다.",
      "두 지점 파형의 도착 시간과 왜곡을 측정해 모델 선택을 검증한다.",
    ],
    sources: [MIT_SIGNALS, TEK_SCOPES],
    safety: [
      "접지형 오실로스코프의 두 채널 접지 클립은 내부에서 보호접지로 공통이므로 서로 다른 전위의 노드에 각각 연결하지 않는다.",
    ],
    question: narrative(
      "같은 트레이스를 저항으로 볼 때와 전송선로로 볼 때는 무엇이 다른가?",
      "모델을 바꾸는 기준은 인터페이스 이름이나 클록 주파수가 아니라 관찰 시간 안에 구조 전체가 같은 전압으로 반응하는가이다.",
    ),
    answer: narrative(
      "관심 시간 동안 구조 전체가 거의 동시에 반응하는지, 전파 지연이 관측 가능한 차이를 만드는지가 다르다.",
      "전파 지연이 에지 시간에 비해 작으면 한 노드로 모을 수 있다. 두 값이 비슷해지면 위치에 따른 전압과 전류가 필요하고 종단·반사를 고려해야 한다.",
    ),
    intuition: narrative(
      "긴 기차를 한 점으로 취급해도 되는지는 기차 길이 자체보다 관찰하려는 시간과 공간의 해상도에 달렸다.",
      "멀리서 천천히 보면 열차 한 대지만 플랫폼 끝의 순간을 보면 앞칸과 뒷칸이 다른 위치에 있다. PCB 배선도 에지가 빨라지면 이 차이가 드러난다.",
    ),
    principle: narrative(
      "집중정수 모델은 구조 크기가 유효 파장보다 충분히 작을 때 유용하다. 빠른 에지는 높은 주파수 성분을 포함하므로 클록 주파수만으로 판단하면 안 된다.",
      "모델 전환은 갑작스러운 물리 경계가 아니다. 필요한 정확도, 드라이버·부하 임피던스, 손실과 관측 위치에 따라 같은 구조도 서로 다른 수준으로 표현할 수 있다.",
    ),
    formula: formulaBlock({
      body: "1차 선별에서는 편도 전파지연 t_pd가 10–90% 상승시간 t_r의 약 1/6 이상이면 전송선 효과를 검토한다.",
      expression: "η = t_pd/t_r,   η ≳ 1/6 → distributed model review",
      label: "전파 지연과 상승시간의 무차원 선별비",
      conditions: [
        "t_pd와 t_r는 같은 시간 단위로 비교하며 t_r는 인터커넥트에 실제로 인가되는 10–90% 에지다.",
        "1/6은 반사 크기·허용 오차에 따라 달라지는 경험적 선별값이지 물리적 불연속 경계가 아니다.",
        "FR-4의 150–190 ps/in 추정은 초기 범위이며 실제 microstrip/stripline 형상과 유효 유전율로 확정한다.",
      ],
      notes: [
        "t_pd와 t_r의 단위는 s이고 η는 무차원이다. 예를 들어 1 ns 에지와 500 ps 편도 지연이면 η=0.5라서 분포 모델 검토가 필요하다.",
        "드라이버와 부하가 정합되어 반사가 작거나 요구 정확도가 낮으면 선별 기준을 넘더라도 단순 모델이 쓸 만할 수 있다. 반대로 큰 임피던스 불연속은 더 짧은 배선에서도 중요하다.",
      ],
    }),
    pcb: pcbBlock(
      "짧은 SPI도 드라이버 에지가 빠르면 반사가 생기며, 긴 저속 센서선도 RC 지연이 지배적일 수 있다. 인터페이스 이름보다 실제 파형이 기준이다.",
      [
        "소스 핀에서 부하 핀까지 실제 배선 길이와 층별 전파 지연을 합산한다.",
        "비아, 커넥터, 스텁과 기준면 전환을 임피던스 불연속 후보로 표시한다.",
        "드라이버 데이터시트의 에지 범위와 실측 에지 가운데 더 보수적인 값으로 선별비를 계산한다.",
        "집중 모델에는 직렬 R·L과 병렬 C를 넣고, 분포 모델에는 실제 특성 임피던스·지연·손실 범위를 넣는다.",
      ],
    ),
    measure: measurementBlock(
      "TDR이 없다면 소스와 부하 근처를 두 채널로 관측해 도착 시간과 오버슈트를 비교한다. 프로브가 동일한 기준을 쓰는지 확인한다.",
      {
        connection: "연결: 전원이 꺼진 상태에서 소스와 부하 근처 테스트 포인트를 찾고 두 프로브의 신호 팁을 각 지점에, 짧은 접지를 같은 안전한 기준면에 연결한다.",
        settings: "설정: 두 채널의 프로브 배율·대역폭·샘플률을 같게 맞추고 에지에 트리거한 뒤 채널 스큐 보정값을 확인한다.",
        observation: "관찰: 50% 교차점의 시간차, 각 지점의 10–90% 상승시간, 첫 오버슈트와 반사 왕복 간격을 측정해 집중 모델 예측과 비교한다.",
        uncertainty: "오차: 채널 고유 지연, 서로 다른 프로브 케이블, 테스트 패드 스텁과 접지 루프가 수십~수백 ps 차이를 만들 수 있으므로 기준 신호로 잔여 스큐를 추정한다.",
      },
    ),
    failure: failureBlock(
      "모든 문제를 SPICE 집중소자로만 설명하거나 반대로 모든 배선을 고주파 전송선으로 과도하게 취급하면 중요한 복잡도와 설계 비용의 균형을 잃는다.",
      [
        "클록 반복률만 보고 빠른 에지의 고조파와 전파 지연을 무시한다.",
        "전송선 모델의 특성 임피던스는 넣었지만 실제 소스·부하·손실과 귀환 경로를 생략한다.",
        "실측과 시뮬레이션 위치가 다른데 파형 차이를 모델 오류로 해석한다.",
      ],
    ),
    checkpoint: checkpointBlock(
      "10 MHz 신호와 1 ns 에지를 가진 20 cm 트레이스에서 어떤 모델을 먼저 선택할지 근거를 세운다.",
      {
        concept: "클록 주파수보다 상승시간이 모델 선택에 직접적인 이유를 설명하라.",
        calculation: "20 cm 배선 지연을 170 ps/in로 추정해 t_pd/t_r를 구하고 1/6 선별값과 비교하라.",
        judgment: "계산상 경계 부근일 때 집중 모델과 전송선 모델 중 어느 것을 먼저 검증할지 허용 오차와 측정 가능성을 포함해 결정하라.",
      },
    ),
  }),
];

export const part01 = part(
  1,
  "orientation",
  "학습의 좌표계",
  "숫자보다 먼저 모델과 질문을 세운다",
  lessons,
  "cyan",
);
