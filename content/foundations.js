export const foundationParts = [
  {
    id: "part-0",
    number: "00",
    title: "학습 지도",
    description: "무엇을 어떤 순서로 연결해서 볼지 먼저 잡습니다.",
    chapters: [
      {
        id: "learning-map",
        title: "PCB를 이해하는 하나의 지도",
        summary:
          "회로, 전자기장, PCB 구조, 측정은 서로 다른 과목이 아니라 같은 현상을 보는 네 개의 창입니다.",
        searchText:
          "학습 순서 study map 회로이론 전자기학 pcb signal integrity power integrity emc oscilloscope",
        duration: "12분",
        level: "입문",
        blocks: [
          {
            type: "hero",
            kicker: "START HERE",
            title: "전류가 돌아오는 길을 그릴 수 있다면, 절반은 이해한 것입니다.",
            text:
              "전압과 전류는 회로도에서 시작하지만 실제로는 도체 주변의 전기장과 자기장, PCB의 유전체와 기준면, 측정 프로브까지 포함한 하나의 시스템 안에서 움직입니다.",
            stats: [
              ["9", "학습 Part"],
              ["4", "관찰 관점"],
              ["1", "연결된 물리 현상"],
            ],
          },
          {
            type: "concept-grid",
            title: "같은 현상을 네 번 보기",
            items: [
              {
                label: "회로이론",
                title: "값을 계산한다",
                text: "전압·전류·임피던스의 관계를 모델로 단순화합니다.",
                tone: "cyan",
              },
              {
                label: "전자기학",
                title: "왜 그런지 설명한다",
                text: "도체 주변의 장과 에너지가 어디에 저장되고 전달되는지 봅니다.",
                tone: "blue",
              },
              {
                label: "PCB",
                title: "공간에 구현한다",
                text: "트레이스·비아·플레인이 의도한 전류 경로를 만들도록 배치합니다.",
                tone: "violet",
              },
              {
                label: "계측",
                title: "현실을 확인한다",
                text: "측정기가 회로를 바꾸는 효과까지 포함해 가설을 검증합니다.",
                tone: "amber",
              },
            ],
          },
          {
            type: "flow",
            title: "추천 학습 흐름",
            steps: [
              ["01", "전하·에너지", "전압과 전류가 무엇을 나타내는지"],
              ["02", "시간·주파수", "C와 L이 변화에 반응하는 방식"],
              ["03", "장과 전송선로", "배선이 더 이상 이상적인 선이 아닐 때"],
              ["04", "SI·PI·EMC", "신호·전원·노이즈를 하나의 경로로"],
              ["05", "계측·검증", "보이는 파형을 의심하며 확인하기"],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "이 가이드의 약속",
            title: "공식에는 반드시 적용 조건을 붙입니다.",
            text:
              "공식만 외우면 경계 조건이 달라지는 순간 틀립니다. 이 가이드는 ‘무엇을 계산하는가’, ‘어떤 가정이 숨어 있는가’, ‘PCB에서는 어떻게 관찰되는가’를 함께 적습니다.",
          },
          {
            type: "quiz",
            question: "왜 PCB 검증 공부에 전자기학이 필요할까요?",
            hint: "배선을 이상적인 0 Ω 선으로 보지 못하는 순간을 생각해보세요.",
            answer:
              "신호의 상승시간이 짧아지면 트레이스의 분포 인덕턴스·커패시턴스와 전파 지연이 동작을 결정합니다. 이때 전류의 리턴 경로, 장 결합, 방사 같은 공간적 현상은 회로도만으로 설명할 수 없습니다.",
          },
        ],
      },
      {
        id: "units-and-scales",
        title: "단위와 스케일 감각",
        summary:
          "pF, nH, ns처럼 작은 수가 빠른 신호에서는 얼마나 큰 효과를 만드는지 수치 감각을 만듭니다.",
        searchText: "SI unit prefix pico nano micro decibel dB wavelength rise time 단위 접두어 데시벨",
        duration: "18분",
        level: "입문",
        blocks: [
          {
            type: "key",
            title: "작다는 말은 시간 스케일 없이는 의미가 없습니다.",
            text:
              "1 nH는 DC에서는 거의 보이지 않지만, 1 ns에 전류가 1 A 변하면 V = L·di/dt에 의해 1 V를 만듭니다.",
          },
          {
            type: "table",
            title: "PCB에서 자주 만나는 접두어",
            columns: ["접두어", "기호", "배수", "감각"],
            rows: [
              ["기가", "G", "10⁹", "1 GHz = 1 ns 주기"],
              ["메가", "M", "10⁶", "100 MHz 오실로스코프"],
              ["킬로", "k", "10³", "10 kΩ 풀업 저항"],
              ["밀리", "m", "10⁻³", "20 mV 리플"],
              ["마이크로", "μ", "10⁻⁶", "10 μF 벌크 커패시터"],
              ["나노", "n", "10⁻⁹", "1 nH 비아 인덕턴스 규모"],
              ["피코", "p", "10⁻¹²", "2 pF 입력 커패시턴스"],
            ],
          },
          {
            type: "formula",
            title: "주기와 주파수",
            expression: "T = 1 / f",
            meaning: "주파수가 높을수록 한 번의 변화에 허용되는 시간이 짧습니다.",
            variables: [
              ["T", "주기 [s]"],
              ["f", "주파수 [Hz]"],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "흔한 함정",
            title: "클록 주파수만 보고 고속 신호를 판단하지 마세요.",
            text:
              "10 MHz 클록이라도 에지가 1 ns라면 수백 MHz 이상의 고주파 성분을 포함합니다. PCB 배선과 계측기의 요구 대역폭은 반복 주파수보다 상승시간에 더 강하게 좌우됩니다.",
          },
          {
            type: "quiz",
            question: "1 nH 경로에서 전류가 2 ns 동안 0 A에서 0.5 A로 변하면 유도 전압은 얼마일까요?",
            hint: "V = L·ΔI/Δt",
            answer:
              "약 0.25 V입니다. 1×10⁻⁹ H × (0.5 A / 2×10⁻⁹ s) = 0.25 V. 아주 작은 기생 인덕턴스도 빠른 전류 변화에서는 무시하기 어렵습니다.",
          },
        ],
      },
    ],
  },
  {
    id: "part-1",
    number: "01",
    title: "회로이론의 바닥",
    description: "전압·전류·에너지에서 시간과 주파수 응답까지 올라갑니다.",
    chapters: [
      {
        id: "charge-voltage-current",
        title: "전하·전압·전류를 다시 정의하기",
        summary:
          "전류는 흐르는 전하의 양이고, 전압은 전하 한 단위를 움직일 수 있는 에너지 차이입니다.",
        searchText: "charge voltage current energy coulomb ampere electric potential 전하 전압 전류 전위차",
        duration: "22분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "전압은 두 점 사이의 값이고, 전류는 한 경계를 통과하는 값입니다.",
            text:
              "‘이 노드의 전압’은 암묵적으로 기준 노드와의 차이를 뜻합니다. ‘이 선의 전류’는 정한 방향으로 단위 시간에 통과하는 전하량을 뜻합니다.",
          },
          {
            type: "formula",
            title: "전류의 정의",
            expression: "i(t) = dq(t) / dt",
            meaning: "전하량 q가 시간에 따라 얼마나 빠르게 변하는지 나타냅니다.",
            variables: [
              ["i", "전류 [A = C/s]"],
              ["q", "전하량 [C]"],
              ["t", "시간 [s]"],
            ],
          },
          {
            type: "formula",
            title: "전압과 에너지",
            expression: "v = dW / dq",
            meaning: "전하 1 C을 이동시키거나 얻을 수 있는 에너지 차이입니다.",
            variables: [
              ["v", "전위차 [V = J/C]"],
              ["W", "에너지 [J]"],
              ["q", "전하량 [C]"],
            ],
          },
          {
            type: "compare",
            title: "물 비유가 맞는 곳과 깨지는 곳",
            left: {
              label: "도움이 되는 부분",
              items: ["압력차 ↔ 전압차", "유량 ↔ 전류", "좁은 관 ↔ 큰 저항"],
            },
            right: {
              label: "반드시 버려야 하는 부분",
              items: [
                "전자 하나가 전원에서 부하까지 빠르게 달리는 모습",
                "신호 에너지가 오직 구리 내부로만 전달된다는 생각",
                "리턴 전류가 남는 공간으로 대충 돌아온다는 생각",
              ],
            },
          },
          {
            type: "callout",
            tone: "measurement",
            label: "측정 연결",
            title: "전압계는 병렬, 전류계는 직렬이지만 여기서 끝이 아닙니다.",
            text:
              "실제 전압계와 프로브에는 입력 저항과 커패시턴스가 있고, 전류 측정에는 션트 저항이나 전류 프로브의 대역폭·삽입 효과가 있습니다. 측정기는 회로 밖의 관찰자가 아닙니다.",
          },
          {
            type: "quiz",
            question: "전압이 존재하면 반드시 전류도 흐를까요?",
            hint: "충전된 커패시터의 두 단자를 떠올려보세요.",
            answer:
              "아닙니다. 전압은 두 점 사이의 에너지 차이를 나타내며, 닫힌 전류 경로와 유한한 임피던스가 있어야 지속적인 전류가 흐릅니다. 이상적인 충전 커패시터는 DC 정상상태에서 전압을 유지하면서 전류는 0입니다.",
          },
        ],
      },
    ],
  },
];
