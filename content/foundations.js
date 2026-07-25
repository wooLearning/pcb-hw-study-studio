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
              ["10", "학습 Part"],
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
      {
        id: "ohm-kcl-kvl",
        title: "저항과 KCL·KVL",
        summary:
          "옴의 법칙은 부품의 관계식이고, KCL과 KVL은 전하와 에너지 보존을 회로 언어로 적은 것입니다.",
        searchText: "ohm law KCL KVL node mesh resistance conductance 키르히호프 옴 노드 루프",
        duration: "28분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "KCL은 전하 보존, KVL은 에너지 보존의 회로 모델입니다.",
            text:
              "노드에 전하가 계속 쌓이지 않는 정상적인 집중정수 모델에서는 들어온 전류와 나간 전류의 합이 같습니다. 닫힌 루프를 한 바퀴 돌면 전위 변화의 합은 0입니다.",
          },
          {
            type: "formula",
            title: "저항의 단자 관계",
            expression: "v = iR",
            meaning: "선형 저항에서는 전압과 전류가 비례합니다. R은 부품과 동작 조건이 정한 비례계수입니다.",
            variables: [
              ["v", "저항 양단 전압 [V]"],
              ["i", "저항 전류 [A]"],
              ["R", "저항 [Ω]"],
            ],
          },
          {
            type: "formula",
            title: "키르히호프 법칙",
            expression: "Σ i_node = 0,   Σ v_loop = 0",
            meaning: "부호는 먼저 정한 전류 방향과 루프 진행 방향을 일관되게 사용하면 됩니다.",
            variables: [
              ["Σ i_node", "노드에 연결된 전류의 대수합"],
              ["Σ v_loop", "폐회로 전압 변화의 대수합"],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "모델의 경계",
            title: "아주 빠른 신호에서는 ‘한 노드가 모두 같은 전압’이라는 가정부터 확인합니다.",
            text:
              "배선의 전파 시간이 신호 변화 시간에 비해 무시할 수 없으면 PCB 트레이스 전체를 하나의 노드로 묶는 집중정수 모델이 부정확해집니다. KCL·KVL이 사라지는 것이 아니라 장과 분포정수 형태로 확장됩니다.",
          },
          {
            type: "quiz",
            question: "1 kΩ과 2 kΩ 직렬 회로에 3 V를 걸면 각 저항의 전압은 얼마일까요?",
            hint: "직렬에서는 같은 전류가 흐르고, 전압 분배는 저항 비와 같습니다.",
            answer:
              "전류는 3 V / 3 kΩ = 1 mA입니다. 따라서 1 kΩ에는 1 V, 2 kΩ에는 2 V가 걸리며 두 전압의 합은 KVL에 따라 3 V입니다.",
          },
        ],
      },
      {
        id: "thevenin-norton",
        title: "테브난·노턴 등가회로",
        summary:
          "복잡한 선형 회로도 두 단자에서 바라보면 하나의 전압원과 저항, 또는 전류원과 저항으로 줄일 수 있습니다.",
        searchText: "Thevenin Norton equivalent source resistance load line 등가회로 전압원 전류원",
        duration: "24분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "등가회로는 내부를 지우는 것이 아니라, 관심 있는 두 단자에서 같은 행동만 남기는 것입니다.",
            text:
              "부하가 보는 개방 전압과 단자 저항이 같으면 내부 구성이 달라도 동일한 테브난 등가회로입니다. 전원 droop, 풀업, 센서 출력의 부하 효과를 빠르게 판단할 수 있습니다.",
          },
          {
            type: "formula",
            title: "테브난과 노턴의 변환",
            expression: "IN = VTH / RTH",
            meaning: "전압원 VTH와 직렬 RTH는 전류원 IN과 병렬 RTH로 바꿀 수 있습니다.",
            variables: [
              ["VTH", "개방회로 단자 전압 [V]"],
              ["RTH", "독립원을 비활성화하고 본 단자 저항 [Ω]"],
              ["IN", "단락회로 전류 [A]"],
            ],
          },
          {
            type: "compare",
            title: "두 표현을 고르는 기준",
            left: {
              label: "테브난이 편한 경우",
              items: ["전압 분배와 부하 전압", "전원 출력 임피던스", "직렬 종단 해석"],
            },
            right: {
              label: "노턴이 편한 경우",
              items: ["병렬 부하 전류", "전류 출력 센서", "여러 전류원의 합성"],
            },
          },
          {
            type: "callout",
            tone: "measurement",
            label: "측정 연결",
            title: "오실로스코프 프로브도 부하입니다.",
            text:
              "신호원의 테브난 저항과 프로브 입력 저항·커패시턴스가 새 분압기와 저역통과 필터를 만듭니다. 고임피던스 노드에서는 프로브를 연결한 순간 파형 자체가 달라질 수 있습니다.",
          },
          {
            type: "quiz",
            question: "출력 저항 1 kΩ인 1 V 소스에 1 kΩ 부하를 연결하면 부하 전압은 얼마일까요?",
            hint: "소스의 RTH와 부하가 전압 분배기를 만듭니다.",
            answer: "0.5 V입니다. ‘무부하에서 1 V’라는 사양만으로 실제 부하 전압을 알 수 없는 이유입니다.",
          },
        ],
      },
      {
        id: "capacitor-inductor",
        title: "커패시터와 인덕터의 본질",
        summary:
          "커패시터는 전기장에, 인덕터는 자기장에 에너지를 저장하며 변화에 대한 반응이 서로 쌍을 이룹니다.",
        searchText: "capacitor inductor electric field magnetic field energy dv dt di dt 커패시터 인덕터",
        duration: "32분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "C는 전압의 급변을, L은 전류의 급변을 허용하려면 매우 큰 전류·전압을 요구합니다.",
            text:
              "이상적인 커패시터 전압과 인덕터 전류가 순간적으로 뛰지 않는다는 말은 절대 금지가 아니라, 순간 변화에 무한대의 구동이 필요하다는 모델의 결과입니다.",
          },
          {
            type: "formula",
            title: "단자 관계",
            expression: "iC = C·dv/dt,   vL = L·di/dt",
            meaning: "변화율이 클수록 C에는 큰 전류가, L에는 큰 전압이 나타납니다.",
            variables: [
              ["C", "커패시턴스 [F]"],
              ["L", "인덕턴스 [H]"],
              ["dv/dt", "전압 변화율 [V/s]"],
              ["di/dt", "전류 변화율 [A/s]"],
            ],
          },
          {
            type: "formula",
            title: "저장 에너지",
            expression: "EC = ½CV²,   EL = ½LI²",
            meaning: "커패시터 에너지는 전압에, 인덕터 에너지는 전류에 각각 제곱으로 비례합니다.",
            variables: [
              ["EC", "전기장 에너지 [J]"],
              ["EL", "자기장 에너지 [J]"],
            ],
          },
          {
            type: "compare",
            title: "DC 정상상태와 전환 순간",
            left: {
              label: "충분히 긴 DC 정상상태",
              items: ["이상적 C: 개방처럼 보임", "이상적 L: 단락처럼 보임", "기생 성분과 누설은 별도"],
            },
            right: {
              label: "빠른 전환 순간",
              items: ["C: 순간 전류 경로 제공", "L: 전류를 유지하려 전압 생성", "배선 자체의 C와 L도 중요"],
            },
          },
          {
            type: "callout",
            tone: "warning",
            label: "흔한 오해",
            title: "커패시터가 노이즈를 ‘먹어서 없애는’ 것은 아닙니다.",
            text:
              "커패시터는 주파수에 따라 낮은 임피던스 경로를 제공해 고주파 전류가 더 작은 루프에서 순환하도록 만듭니다. 전류가 어디에서 와서 어디로 돌아가는지까지 그려야 디커플링을 이해한 것입니다.",
          },
          {
            type: "quiz",
            question: "10 pF 노드 전압을 1 ns 동안 1 V 바꾸는 데 필요한 평균 전류는 얼마일까요?",
            hint: "i = C·ΔV/Δt",
            answer: "10 mA입니다. 작은 입력 커패시턴스도 매우 빠른 에지에서는 눈에 띄는 구동 전류를 요구합니다.",
          },
        ],
      },
      {
        id: "transient-response",
        title: "RC·RL·RLC 과도현상",
        summary:
          "스위치를 바꾼 직후부터 새로운 정상상태에 도달할 때까지 에너지가 이동하는 과정을 시간영역에서 읽습니다.",
        searchText: "transient time constant RC RL RLC step response damping overshoot ringing 시정수 과도응답 감쇠",
        duration: "36분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "시정수는 ‘반응이 끝나는 시간’이 아니라 지수 응답의 속도 눈금입니다.",
            text:
              "1τ에서 최종 변화량의 약 63.2%, 3τ에서 약 95%, 5τ에서 약 99.3%에 도달합니다. 초기값과 최종값을 먼저 구한 뒤 지수항을 붙이면 실수가 줄어듭니다.",
          },
          {
            type: "formula",
            title: "1차 회로의 시정수",
            expression: "τRC = RTH·C,   τRL = L / RTH",
            meaning: "에너지 저장소가 바라보는 테브난 저항 RTH를 사용합니다.",
            variables: [
              ["τ", "시정수 [s]"],
              ["RTH", "저장소 단자에서 본 등가 저항 [Ω]"],
              ["C", "커패시턴스 [F]"],
              ["L", "인덕턴스 [H]"],
            ],
          },
          {
            type: "figure",
            title: "RC 스텝 응답과 1·3·5 시정수",
            src: "assets/diagrams/rc-transient.svg",
            alt: "입력 스텝 이후 커패시터 전압이 상승하고 전류가 감소하며 1, 3, 5 시정수 지점이 표시된 그래프",
            caption:
              "1τ는 약 63.2%, 3τ는 약 95%, 5τ는 약 99.3% 지점입니다. 전류는 같은 속도로 초기값에서 0을 향해 감소합니다.",
          },
          {
            type: "flow",
            title: "과도응답 풀이 순서",
            steps: [
              ["01", "t = 0⁻", "스위칭 직전 충분히 안정된 값을 구합니다."],
              ["02", "연속 조건", "vC(0⁺)=vC(0⁻), iL(0⁺)=iL(0⁻)를 적용합니다."],
              ["03", "t → ∞", "새 DC 정상상태를 구합니다."],
              ["04", "τ 계산", "저장소가 바라보는 등가 저항을 찾습니다."],
              ["05", "파형 확인", "초기 기울기와 에너지 방향이 맞는지 봅니다."],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "PCB 연결",
            title: "링잉은 ‘디지털 잡음’이 아니라 기생 L과 C 사이의 에너지 교환일 수 있습니다.",
            text:
              "트레이스·비아·패키지 인덕턴스와 입력·패드 커패시턴스가 2차 회로를 만들면 에지 이후 에너지가 왕복합니다. 저항성 손실과 종단이 감쇠를 결정합니다.",
          },
          {
            type: "quiz",
            question: "10 kΩ과 100 nF의 RC 시정수와 약 99% 충전 시간은 얼마일까요?",
            hint: "τ = RC, 약 5τ에서 99% 이상입니다.",
            answer: "τ = 1 ms이고, 약 5 ms에서 최종값의 99% 이상에 도달합니다.",
          },
        ],
      },
      {
        id: "impedance-frequency",
        title: "임피던스·위상·공진",
        summary:
          "저항, 커패시터, 인덕터를 주파수에 따라 크기와 위상이 달라지는 하나의 언어로 묶습니다.",
        searchText: "impedance reactance phase resonance bode frequency domain complex jomega 임피던스 리액턴스 위상 공진",
        duration: "38분",
        level: "기초+",
        blocks: [
          {
            type: "key",
            title: "임피던스는 사인파 정상상태에서 전압과 전류의 크기비와 위상차를 함께 표현합니다.",
            text:
              "‘고주파가 잘 흐른다’는 표현보다 어느 주파수에서 임피던스 크기가 얼마이고 위상이 어떤지를 말해야 정확합니다.",
          },
          {
            type: "formula",
            title: "기본 소자의 임피던스",
            expression: "ZR = R,   ZC = 1/(jωC),   ZL = jωL",
            meaning: "C의 크기는 주파수와 함께 감소하고, L의 크기는 주파수와 함께 증가합니다.",
            variables: [
              ["j", "√−1, 90° 위상 회전을 나타냄"],
              ["ω", "각주파수 2πf [rad/s]"],
              ["Z", "복소 임피던스 [Ω]"],
            ],
          },
          {
            type: "formula",
            title: "이상적인 LC 공진",
            expression: "f0 = 1 / (2π√LC)",
            meaning: "유도성 리액턴스와 용량성 리액턴스의 크기가 같아지는 주파수입니다.",
            variables: [
              ["f0", "공진 주파수 [Hz]"],
              ["L", "인덕턴스 [H]"],
              ["C", "커패시턴스 [F]"],
            ],
          },
          {
            type: "compare",
            title: "시간영역과 주파수영역",
            left: {
              label: "시간영역",
              items: ["에지, 지연, 오버슈트", "스텝 응답", "오실로스코프 파형"],
            },
            right: {
              label: "주파수영역",
              items: ["이득과 위상", "공진과 대역폭", "스펙트럼·네트워크 분석"],
            },
          },
          {
            type: "callout",
            tone: "warning",
            label: "적용 조건",
            title: "한 개 주파수의 임피던스로 디지털 에지를 전부 설명할 수 없습니다.",
            text:
              "에지는 넓은 주파수 성분의 합입니다. 각 성분이 서로 다른 이득과 위상 지연을 겪으면 파형 모양이 달라집니다. 그래서 대역폭과 전달함수를 범위로 봐야 합니다.",
          },
          {
            type: "calculator",
            calculator: "rc-cutoff",
            title: "RC 차단주파수 계산기",
            description:
              "저항과 커패시턴스가 만드는 이상적인 1차 저역통과 필터의 −3 dB 주파수를 계산합니다.",
            fields: [
              { name: "resistance", label: "저항", unit: "kΩ", value: 1 },
              { name: "capacitance", label: "커패시턴스", unit: "nF", value: 100 },
            ],
            initialNote: "기생 성분과 소스·부하 임피던스가 무시되는 이상적인 RC 모델입니다.",
          },
          {
            type: "quiz",
            question: "10 nH와 10 pF가 만드는 이상적 공진 주파수는 대략 얼마일까요?",
            hint: "f0 = 1/(2π√LC)",
            answer: "약 503 MHz입니다. 작은 기생 성분도 수백 MHz 영역에서 공진을 만들 수 있음을 보여줍니다.",
          },
        ],
      },
      {
        id: "semiconductor-basics",
        title: "다이오드·트랜지스터·연산증폭기 기초",
        summary:
          "보드에서 가장 자주 만나는 능동소자를 ‘스위치’와 ‘증폭기’라는 이상화 뒤의 실제 제한까지 함께 봅니다.",
        searchText: "diode BJT MOSFET op amp feedback saturation slew rate transistor 반도체 연산증폭기",
        duration: "34분",
        level: "기초",
        blocks: [
          {
            type: "key",
            title: "능동소자는 입력에 따라 에너지 흐름을 제어하지만, 전원·바이어스·동작 범위를 벗어나면 이상 모델이 깨집니다.",
            text:
              "다이오드의 순방향 전압, MOSFET의 게이트 전하, 연산증폭기의 입력 공통모드·출력 스윙·GBW는 보드 동작을 결정하는 실제 조건입니다.",
          },
          {
            type: "table",
            title: "초기 디버깅에서 볼 제한",
            columns: ["소자", "이상 모델", "반드시 확인할 실제 항목"],
            rows: [
              ["다이오드", "한 방향 스위치", "VF, 누설, 역회복, 정격"],
              ["MOSFET", "전압 제어 스위치", "VGS, RDS(on), QG, SOA, 바디 다이오드"],
              ["BJT", "전류 제어 증폭기", "β 분산, VBE, 포화, 열"],
              ["Op Amp", "무한 이득 차동 증폭기", "GBW, slew rate, 입력/출력 범위, 안정성"],
            ],
          },
          {
            type: "formula",
            title: "비반전 연산증폭기의 이상적 폐루프 이득",
            expression: "Av = 1 + Rf / Rg",
            meaning: "음귀환과 선형 동작, 충분한 개방루프 이득이 확보된 범위에서 성립합니다.",
            variables: [
              ["Av", "폐루프 전압 이득"],
              ["Rf", "출력-반전입력 귀환 저항 [Ω]"],
              ["Rg", "반전입력-기준 저항 [Ω]"],
            ],
          },
          {
            type: "callout",
            tone: "measurement",
            label: "보드 관찰",
            title: "논리 신호가 흔들리면 먼저 전원·입력 범위·리턴 경로를 봅니다.",
            text:
              "증상만 보고 IC 불량을 가정하기 전에 핀 바로 근처의 전원, 기준 전압, enable/reset, 출력 부하를 확인합니다. 데이터시트의 typical 회로보다 absolute maximum과 timing 조건이 먼저입니다.",
          },
          {
            type: "quiz",
            question: "연산증폭기 출력이 예상 이득보다 낮을 때 저항값만 다시 계산하면 충분할까요?",
            hint: "전원 전압, 출력 스윙, GBW, slew rate를 떠올려보세요.",
            answer:
              "아닙니다. DC에서는 입력 공통모드와 출력 스윙, AC에서는 GBW와 slew rate, 부하와 안정성까지 확인해야 합니다. 이상적 저항 이득식은 이 조건 안에서만 유효합니다.",
          },
        ],
      },
    ],
  },
];
