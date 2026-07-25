export const integrityEmcParts = [
  {
    id: "part-4",
    number: "04",
    title: "신호 무결성 · SI",
    description: "상승시간, 전송선로, 반사, 크로스토크와 타이밍을 연결합니다.",
    chapters: [
      {
        id: "rise-time-bandwidth",
        title: "주파수보다 상승시간",
        summary:
          "디지털 신호의 반복 주파수보다 에지가 얼마나 빠르게 변하는지가 PCB가 고속 구조로 동작하는 시점을 결정합니다.",
        searchText: "rise time bandwidth knee frequency edge rate harmonic 상승시간 대역폭 에지 고조파",
        duration: "28분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "10 MHz 클록도 상승시간이 1 ns라면 고속 신호입니다.",
            text:
              "클록 주기는 100 ns지만 에지는 1 ns 안에 변합니다. 이 짧은 시간 구조가 트레이스 전파 지연, 반사, 프로브 대역폭 요구를 정합니다.",
          },
          {
            type: "formula",
            title: "단일 극 저역통과의 대역폭–상승시간 근사",
            expression: "tr ≈ 0.35 / BW",
            meaning: "가우시안 또는 다른 응답에서는 계수가 달라질 수 있는 1차 근사입니다.",
            variables: [
              ["tr", "10–90% 상승시간 [s]"],
              ["BW", "−3 dB 대역폭 [Hz]"],
            ],
          },
          {
            type: "compare",
            title: "무엇이 설계를 지배하는가",
            left: {
              label: "반복 주파수",
              items: ["평균 토글 횟수", "주기·기본파", "전력과 스펙트럼 선 간격"],
            },
            right: {
              label: "상승·하강시간",
              items: ["고주파 성분 범위", "전송선로 판정", "반사·크로스토크·EMI 민감도"],
            },
          },
          {
            type: "callout",
            tone: "insight",
            label: "설계 레버",
            title: "필요 이상으로 빠른 에지는 성능이 아니라 비용일 수 있습니다.",
            text:
              "타이밍 마진을 만족하는 범위에서 drive strength나 slew rate를 낮추면 반사, 크로스토크, ground bounce와 EMI가 줄 수 있습니다.",
          },
          {
            type: "quiz",
            question: "대역폭 100 MHz인 1차 응답 시스템의 자체 상승시간은 대략 얼마일까요?",
            hint: "tr ≈ 0.35/BW",
            answer: "약 3.5 ns입니다. 1 ns 에지를 정확히 보려면 이보다 훨씬 넓은 측정 대역폭이 필요합니다.",
          },
        ],
      },
      {
        id: "transmission-line",
        title: "트레이스가 전송선로가 되는 순간",
        summary:
          "배선의 전파 시간이 에지 시간에 비해 무시할 수 없으면 전압과 전류는 위치에 따라 달라지고 진행파로 보아야 합니다.",
        searchText: "transmission line propagation delay electrical length characteristic impedance 전송선로 전파지연 전기적길이 특성임피던스",
        duration: "36분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "전송선로 여부는 길이만이 아니라 길이와 상승시간의 비로 판단합니다.",
            text:
              "같은 10 cm 트레이스도 느린 제어 신호에서는 집중정수 배선처럼, 500 ps 에지에서는 긴 전송선로처럼 보일 수 있습니다.",
          },
          {
            type: "formula",
            title: "특성 임피던스의 개념식",
            expression: "Z0 = √((R + jωL) / (G + jωC))",
            meaning: "단위 길이당 R, L, G, C가 정하는 진행파의 전압/전류 비입니다.",
            variables: [
              ["Z0", "특성 임피던스 [Ω]"],
              ["R, L", "단위 길이당 직렬 저항 [Ω/m], 인덕턴스 [H/m]"],
              ["G, C", "단위 길이당 병렬 컨덕턴스 [S/m], 커패시턴스 [F/m]"],
            ],
          },
          {
            type: "prose",
            title: "전기적 길이 판단",
            html:
              "<p>실무에서는 트레이스의 단방향 전파 지연이 상승시간의 약 1/6 이상이면 전송선로 효과를 검토하는 경험칙을 자주 씁니다. 이는 절대 법칙이 아니라 허용 오차와 토폴로지에 따라 바뀌는 경고선입니다.</p><p>정확한 판단은 드라이버 출력 임피던스, 부하, 배선 지연, 허용 오버슈트·타이밍 마진을 함께 시뮬레이션하거나 측정해 내립니다.</p>",
          },
          {
            type: "callout",
            tone: "warning",
            label: "용어 구분",
            title: "특성 임피던스 Z0는 멀티미터로 잰 DC 저항이 아닙니다.",
            text:
              "Z0는 진행 중인 파의 V/I 비입니다. 충분히 긴 선로의 입력에서는 종단 정보가 돌아오기 전 Z0처럼 보이고, 정상 DC에서는 도체 저항과 부하가 보입니다.",
          },
          {
            type: "quiz",
            question: "길이가 짧으면 항상 전송선로 해석이 필요 없을까요?",
            hint: "신호의 공간 길이는 전파 속도 × 상승시간입니다.",
            answer:
              "아닙니다. 에지가 더 빨라지면 같은 물리 길이도 전기적으로 길어집니다. 길이는 상승시간과 전파 지연에 상대적으로 판단해야 합니다.",
          },
        ],
      },
      {
        id: "reflection-termination",
        title: "반사와 종단",
        summary:
          "진행파가 임피던스 불연속을 만나면 일부 에너지가 되돌아오며, 종단은 그 반사를 의도한 위치와 크기로 제어합니다.",
        searchText: "reflection coefficient termination source series parallel TDR ringing 반사계수 종단 직렬 병렬",
        duration: "40분",
        level: "중급",
        blocks: [
          {
            type: "key",
            title: "반사는 ‘신호가 빨라서’가 아니라 진행파가 다른 임피던스를 만나기 때문에 생깁니다.",
            text:
              "빠른 에지는 불연속을 더 잘 드러내고, 되돌아온 반사가 논리 임계값을 다시 통과하면 이중 클록·오동작으로 이어질 수 있습니다.",
          },
          {
            type: "formula",
            title: "부하 반사계수",
            expression: "ΓL = (ZL − Z0) / (ZL + Z0)",
            meaning: "Γ = 0이면 정합, +1이면 이상적 개방, −1이면 이상적 단락입니다.",
            variables: [
              ["ΓL", "부하에서 전압 반사계수"],
              ["ZL", "부하 임피던스 [Ω]"],
              ["Z0", "선로 특성 임피던스 [Ω]"],
            ],
          },
          {
            type: "figure",
            title: "진행파와 반사파의 왕복",
            src: "assets/diagrams/transmission-reflection.svg",
            alt: "소스, 전송선로, 부하 사이를 진행하는 입사파와 임피던스 불연속에서 되돌아오는 반사파",
            caption:
              "수신단과 소스단의 반사계수, 선로 왕복 지연이 관측 파형의 계단과 링잉 간격을 결정합니다.",
          },
          {
            type: "table",
            title: "대표 종단 방식",
            columns: ["방식", "위치", "장점", "주의"],
            rows: [
              ["소스 직렬", "드라이버 근처", "낮은 DC 전력, point-to-point", "수신단에서 한 번에 완성"],
              ["병렬", "수신단", "수신단 즉시 정합", "DC 전력, 전압 레벨"],
              ["Thevenin", "수신단", "원하는 bias 가능", "부품·전력 증가"],
              ["AC", "수신단", "DC 전력 절감", "패턴 의존, 시정수"],
            ],
          },
          {
            type: "calculator",
            calculator: "reflection",
            title: "부하 반사계수 계산기",
            description:
              "실수 저항으로 단순화한 부하와 선로 임피던스로 최초 전압 반사의 방향과 크기를 확인합니다.",
            fields: [
              { name: "characteristic", label: "선로 특성 임피던스", unit: "Ω", value: 50 },
              { name: "load", label: "부하 임피던스", unit: "Ω", value: 100 },
            ],
            initialNote: "복소 임피던스와 주파수 의존성은 생략한 1차 모델입니다.",
          },
          {
            type: "quiz",
            question: "50 Ω 선로를 50 Ω로 종단하면 이상적 반사계수는 얼마일까요?",
            hint: "분자 ZL−Z0를 보세요.",
            answer: "0입니다. 진행파 에너지가 부하에 흡수되고 이상적인 부하 반사는 없습니다.",
          },
        ],
      },
      {
        id: "crosstalk-timing",
        title: "크로스토크·지터·타이밍 마진",
        summary:
          "인접 배선의 전기장·자기장 결합이 잡음과 지연 변화를 만들고, 이것이 수신 타이밍 창을 잠식합니다.",
        searchText: "crosstalk NEXT FEXT jitter setup hold eye diagram timing margin 크로스토크 지터 셋업 홀드 아이",
        duration: "38분",
        level: "중급",
        blocks: [
          {
            type: "key",
            title: "크로스토크는 공격 신호의 에지가 피해 선로에 만든 원치 않는 진행파입니다.",
            text:
              "평행 길이, 거리, 기준면과의 결합, 에지 속도, 종단이 크기를 정합니다. 단순한 3W 규칙보다 실제 stackup과 허용 잡음이 중요합니다.",
          },
          {
            type: "figure",
            title: "인접 트레이스의 용량성·유도성 결합",
            src: "assets/diagrams/crosstalk-coupling.svg",
            alt: "공격 트레이스와 피해 트레이스 사이의 상호 커패시턴스와 상호 인덕턴스, 근단과 원단 잡음",
            caption:
              "기준면에 더 가깝고 트레이스 사이가 멀수록 상호 결합보다 기준면 결합이 상대적으로 강해집니다.",
          },
          {
            type: "formula",
            title: "타이밍 예산의 개념",
            expression: "Margin = Window − (Tsetup/hold + Tflight + Tskew + Tjitter)",
            meaning: "정확한 항목과 부호는 인터페이스 정의에 따라 달라지지만 모든 불확실성을 예산으로 합치는 관점이 핵심입니다.",
            variables: [
              ["Tflight", "배선 전파 지연"],
              ["Tskew", "신호 간 도착시간 차이"],
              ["Tjitter", "시간 변동"],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "대책 우선순위",
            title: "거리만 늘리기 전에 기준면과 평행 구간을 봅니다.",
            text:
              "연속 기준면에 가깝게 배치하고, 민감 신호와 빠른 신호의 평행 길이를 줄이며, 에지를 필요 이상 빠르게 만들지 않는 것이 효과적입니다.",
          },
          {
            type: "quiz",
            question: "두 트레이스 사이 거리만 같다면 기준면이 더 가까운 구조가 일반적으로 크로스토크에 유리한 이유는 무엇일까요?",
            hint: "전기장과 자기장이 어느 도체에 더 강하게 결합할지 생각하세요.",
            answer:
              "각 트레이스가 서로보다 기준면에 더 강하게 결합하고 장이 좁은 영역에 갇히므로 상호 결합 비율이 줄어드는 경향이 있습니다.",
          },
        ],
      },
    ],
  },
  {
    id: "part-5",
    number: "05",
    title: "전원 무결성 · PI",
    description: "부하가 요구하는 순간 전류와 허용 전압 변동을 PDN 임피던스로 관리합니다.",
    chapters: [
      {
        id: "pdn-target-impedance",
        title: "PDN과 목표 임피던스",
        summary:
          "전원은 고정된 숫자가 아니라 주파수에 따라 달라지는 소스·배선·플레인·커패시터·부하의 임피던스망입니다.",
        searchText: "PDN target impedance transient current voltage tolerance power delivery network 목표임피던스 전원분배망",
        duration: "34분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "전압 변동을 제한하려면 부하 전류가 보는 PDN 임피던스를 주파수 범위 전체에서 낮춰야 합니다.",
            text:
              "레귤레이터는 낮은 주파수, 벌크 커패시터는 중저주파, 로컬 디커플링과 패키지·온다이 커패시턴스는 더 높은 주파수의 전류를 주로 담당합니다.",
          },
          {
            type: "formula",
            title: "목표 임피던스",
            expression: "Ztarget = ΔVallow / ΔIstep",
            meaning: "허용 전압 변화와 예상 최대 부하 전류 스텝으로 정하는 1차 설계 목표입니다.",
            variables: [
              ["ΔVallow", "허용 전압 변동 [V]"],
              ["ΔIstep", "부하 전류 변화 [A]"],
              ["Ztarget", "목표 PDN 임피던스 [Ω]"],
            ],
          },
          {
            type: "figure",
            title: "주파수에 따른 PDN 공급원의 역할",
            src: "assets/diagrams/pdn-frequency-bands.svg",
            alt: "레귤레이터, 벌크 커패시터, PCB MLCC, 패키지와 온다이 커패시턴스가 겹쳐 전류를 공급하는 주파수 대역 개념도",
            caption:
              "대역은 서로 겹치며 정확한 경계는 시스템마다 다릅니다. 중요한 것은 부하가 보는 전체 임피던스가 목표 아래에 머무는지입니다.",
          },
          {
            type: "prose",
            title: "주파수별로 공급원이 달라지는 이유",
            html:
              "<p>멀리 있는 레귤레이터는 제어루프 대역폭과 배선 인덕턴스 때문에 ns 단위 전류를 즉시 공급하지 못합니다. 먼저 부하 가까이 저장된 전하가 움직이고, 시간이 지나면서 더 멀리 있는 커패시터와 레귤레이터가 에너지를 보충합니다.</p><p>따라서 ‘커패시턴스 총합’보다 각 주파수에서 부하까지의 전체 경로 임피던스가 중요합니다.</p>",
          },
          {
            type: "callout",
            tone: "warning",
            label: "경험칙의 한계",
            title: "핀마다 0.1 μF 하나라는 규칙만으로 PDN이 설계되지는 않습니다.",
            text:
              "부하 스펙트럼, 허용 ripple, 패키지와 PCB 인덕턴스, 커패시터 bias 특성, 공진과 레귤레이터 안정성을 함께 봐야 합니다.",
          },
          {
            type: "quiz",
            question: "허용 변동 30 mV, 전류 스텝 1 A라면 목표 임피던스는 얼마일까요?",
            hint: "Ztarget = ΔV/ΔI",
            answer: "30 mΩ입니다. 관심 주파수 범위에서 부하가 보는 PDN 임피던스를 이 값 아래로 관리하는 것이 목표입니다.",
          },
        ],
      },
      {
        id: "real-capacitors",
        title: "실제 커패시터와 자기공진",
        summary:
          "명목 C와 함께 ESR·ESL·DC bias·온도 특성을 봐야 디커플링이 어느 주파수에서 작동하는지 알 수 있습니다.",
        searchText: "ESR ESL SRF self resonant frequency anti resonance DC bias MLCC 실제커패시터 자기공진",
        duration: "36분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "자기공진 아래에서는 용량성, 위에서는 ESL이 지배해 인덕턴스처럼 보입니다.",
            text:
              "명목 용량이 큰 부품이 모든 주파수에서 더 좋은 것은 아닙니다. 패키지, 실장, 비아와 부하까지의 루프 인덕턴스가 고주파 성능을 제한합니다.",
          },
          {
            type: "figure",
            title: "실제 커패시터의 임피던스 곡선",
            src: "assets/diagrams/capacitor-impedance.svg",
            alt: "주파수 증가에 따라 임피던스가 감소하다 자기공진에서 최소가 되고 이후 증가하는 로그 그래프",
            caption:
              "저주파는 C, 최소점 근처는 ESR, 고주파는 ESL이 주로 지배합니다. 실제 값은 제조사 임피던스 데이터로 확인합니다.",
          },
          {
            type: "formula",
            title: "이상화한 자기공진",
            expression: "fSRF ≈ 1 / (2π√(ESL·C))",
            meaning: "실제 부품과 실장 구조는 더 복잡하지만 C와 ESL의 균형점을 보여주는 근사입니다.",
            variables: [
              ["fSRF", "자기공진 주파수 [Hz]"],
              ["ESL", "등가 직렬 인덕턴스 [H]"],
              ["C", "유효 커패시턴스 [F]"],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "실장 연결",
            title: "커패시터 값보다 먼저 전류 루프를 짧고 넓게 만듭니다.",
            text:
              "전원 핀–커패시터–기준면–부하로 닫히는 고주파 루프에서 트레이스와 비아 인덕턴스를 줄여야 부품 자체 성능이 살아납니다.",
          },
          {
            type: "quiz",
            question: "자기공진보다 훨씬 높은 주파수에서 커패시터 용량을 키우면 항상 임피던스가 낮아질까요?",
            hint: "그 영역에서 지배하는 성분을 보세요.",
            answer:
              "아닙니다. 고주파에서는 ESL과 실장 인덕턴스가 지배하므로 용량 증가만으로 개선되지 않으며 오히려 공진 구조가 바뀔 수 있습니다.",
          },
        ],
      },
      {
        id: "decoupling-layout",
        title: "디커플링 루프와 플레인",
        summary:
          "디커플링 커패시터의 위치와 비아, 기준면 구조가 순간 전류 루프의 인덕턴스를 결정합니다.",
        searchText: "decoupling bypass placement loop inductance via power plane 디커플링 바이패스 배치 루프인덕턴스",
        duration: "34분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "‘가깝게’의 의미는 자로 잰 거리보다 고주파 전류 루프의 총 인덕턴스가 작다는 뜻입니다.",
            text:
              "핀에서 커패시터까지의 전원 경로와 커패시터에서 기준면·부하로 돌아가는 경로를 함께 보며, 긴 가는 neck와 멀리 떨어진 비아를 피합니다.",
          },
          {
            type: "figure",
            title: "좋은 디커플링과 나쁜 디커플링 루프",
            src: "assets/diagrams/decoupling-loop.svg",
            alt: "IC 전원 핀과 커패시터, 전원 및 그라운드 비아가 만드는 작은 루프와 큰 루프 비교",
            caption:
              "부품 위치가 가까워 보여도 비아 배치와 plane 진입 경로 때문에 루프가 커질 수 있습니다.",
          },
          {
            type: "table",
            title: "레이아웃 체크",
            columns: ["항목", "좋은 방향", "이유"],
            rows: [
              ["핀–패드", "짧고 넓게", "직렬 L/R 감소"],
              ["비아", "패드 가까이, 필요 시 병렬", "경로 인덕턴스 감소"],
              ["plane 쌍", "얇은 유전체로 가깝게", "분포 C와 낮은 루프 L"],
              ["커패시터 값", "임피던스 데이터 기반", "공진·bias 고려"],
              ["벌크", "부하 그룹과 레귤레이터 사이", "느린 전류 보충"],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "안티레조넌스",
            title: "서로 다른 커패시터를 병렬로 놓으면 특정 주파수에서 임피던스 피크가 생길 수 있습니다.",
            text:
              "한 부품의 용량성과 다른 부품·배선의 유도성이 높은 Q 공진을 만들 수 있습니다. ESR, 값 분포와 전체 PDN 시뮬레이션·측정으로 확인합니다.",
          },
          {
            type: "quiz",
            question: "커패시터와 IC가 같은 면에서 가까운데 GND 비아가 멀다면 고주파 디커플링은 왜 나빠질까요?",
            hint: "전류는 폐루프를 완성해야 합니다.",
            answer:
              "리턴이 먼 비아까지 우회해 루프 면적과 인덕턴스가 커집니다. 커패시터의 낮은 자체 임피던스가 긴 실장 경로에 가려집니다.",
          },
        ],
      },
      {
        id: "regulator-transient-ground-bounce",
        title: "레귤레이터 응답·리플·그라운드 바운스",
        summary:
          "전원 변환기의 제어루프, 스위칭 전류, 배선 인덕턴스와 공유 리턴이 보드 전압을 어떻게 흔드는지 봅니다.",
        searchText: "regulator loop transient ripple ground bounce SSN Ldi dt load step 레귤레이터 과도응답 리플 그라운드바운스",
        duration: "38분",
        level: "중급",
        blocks: [
          {
            type: "key",
            title: "전원 핀의 전압은 레귤레이터 설정값에서 경로의 IR drop과 L·di/dt, 제어응답을 뺀 실제 결과입니다.",
            text:
              "부하 스텝 직후에는 로컬 커패시터가 버티고, 이후 레귤레이터 루프가 전류를 늘립니다. 너무 느리거나 불안정하면 droop, overshoot, ringing이 생깁니다.",
          },
          {
            type: "formula",
            title: "경로 인덕턴스가 만드는 전압",
            expression: "Vbounce = Lpath · di/dt",
            meaning: "공유 리턴 경로의 빠른 전류 변화가 기준 전압 자체를 움직입니다.",
            variables: [
              ["Lpath", "공유 경로 인덕턴스 [H]"],
              ["di/dt", "전류 변화율 [A/s]"],
              ["Vbounce", "기준 이동 전압 [V]"],
            ],
          },
          {
            type: "prose",
            title: "리플을 두 종류로 나눠 보기",
            html:
              "<p>저주파 리플은 변환기의 스위칭·제어·부하 변화와 연관되고, 에지 부근의 고주파 spike와 ringing은 hot loop 기생 L/C와 측정 루프의 영향을 크게 받습니다.</p><p>오실로스코프 bandwidth limit와 spring ground를 바꿔 같은 현상을 분리해 보는 것이 유용합니다. 단, 필터로 숨긴 파형을 실제 개선으로 착각하면 안 됩니다.</p>",
          },
          {
            type: "callout",
            tone: "measurement",
            label: "측정 연결",
            title: "리플은 전원 핀과 가장 가까운 GND에서 짧은 루프로 측정합니다.",
            text:
              "긴 프로브 접지선은 스위칭 자기장을 받아들이고 자체 공진을 더해 수십~수백 mV의 가짜 spike를 만들 수 있습니다.",
          },
          {
            type: "quiz",
            question: "1 nH 공유 경로에서 전류가 0.5 ns 동안 0.2 A 변하면 이상화한 bounce는 얼마일까요?",
            hint: "V = L·ΔI/Δt",
            answer: "0.4 V입니다. 매우 작은 인덕턴스도 동시 스위칭처럼 빠른 전류 변화에서는 큰 기준 이동을 만들 수 있습니다.",
          },
        ],
      },
    ],
  },
  {
    id: "part-6",
    number: "06",
    title: "EMC · EMI",
    description: "노이즈의 발생원, 결합 경로와 안테나가 되는 구조를 체계적으로 찾습니다.",
    chapters: [
      {
        id: "emc-mental-model",
        title: "발생원–경로–피해 회로",
        summary:
          "EMC 문제를 소스의 크기, 결합 경로의 전달, 피해 회로의 민감도라는 세 요소로 분해합니다.",
        searchText: "EMC EMI source path victim emission immunity susceptibility 발생원 경로 피해회로 방출 내성",
        duration: "26분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "EMI 대책은 소스·경로·피해 회로 중 하나 이상을 충분히 약하게 만드는 일입니다.",
            text:
              "에지를 늦추고, 루프를 줄이고, 필터를 넣고, 실드하고, 수신 임계와 접지를 개선하는 대책은 모두 이 세 위치 중 하나에 작용합니다.",
          },
          {
            type: "figure",
            title: "EMC 문제의 세 요소",
            src: "assets/diagrams/emc-source-path-victim.png",
            alt: "노이즈 발생원에서 전도, 용량, 유도, 방사 경로를 거쳐 피해 회로로 전달되는 구조",
            caption:
              "대책을 적용하기 전에 어느 소스의 어떤 경로가 어느 피해 기능을 흔드는지 가설을 세웁니다.",
          },
          {
            type: "compare",
            title: "방출과 내성",
            left: {
              label: "Emission",
              items: ["제품이 밖으로 내보내는 노이즈", "전도·방사 방출", "수신기·규격 한계에 영향"],
            },
            right: {
              label: "Immunity",
              items: ["외부 교란을 견디는 능력", "ESD·EFT·RF·surge 등", "기능 성능 기준으로 판정"],
            },
          },
          {
            type: "callout",
            tone: "warning",
            label: "규격 주의",
            title: "한계값과 시험법은 제품군·포트·환경·지역에 따라 다릅니다.",
            text:
              "인터넷의 단일 표를 보편값처럼 쓰지 말고 적용되는 CISPR/IEC/FCC/산업 규격과 시험소 조건을 확인합니다.",
          },
          {
            type: "quiz",
            question: "노이즈 소스를 완전히 제거하지 못하면 EMC 문제는 반드시 남을까요?",
            hint: "문제가 완성되려면 세 요소가 모두 필요합니다.",
            answer:
              "아닙니다. 결합 경로를 약화하거나 피해 회로의 내성을 높여도 문제를 해결할 수 있습니다. 비용과 부작용이 가장 작은 지점을 고릅니다.",
          },
        ],
      },
      {
        id: "common-differential-mode",
        title: "공통모드와 차동모드",
        summary:
          "두 도체의 전류가 서로 반대인 차동모드와 같은 방향으로 흐르는 공통모드를 구분하면 필터와 케이블 방사를 이해하기 쉬워집니다.",
        searchText: "common mode differential mode cable radiation choke balance 공통모드 차동모드 케이블 방사 초크",
        duration: "32분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "아주 작은 공통모드 전류도 긴 케이블을 효율적인 안테나로 만들 수 있습니다.",
            text:
              "차동 전류의 장은 가까운 반대 전류로 상쇄되기 쉽지만, 두 선에 같은 방향으로 흐르는 공통모드 전류는 멀리 떨어진 리턴을 사용해 큰 루프를 만듭니다.",
          },
          {
            type: "figure",
            title: "차동모드와 공통모드 전류",
            src: "assets/diagrams/common-differential-mode.svg",
            alt: "두 선에서 반대 방향으로 흐르는 차동 전류와 같은 방향으로 흐르고 섀시를 통해 돌아오는 공통모드 전류 비교",
            caption:
              "실제 차동쌍의 비대칭, 기준면 전환, 커넥터 불균형이 mode conversion을 일으킵니다.",
          },
          {
            type: "table",
            title: "필터 부품이 보는 모드",
            columns: ["부품", "주로 작용", "핵심 조건"],
            rows: [
              ["차동 직렬 L/ferrite", "차동·공통 모두 가능", "전류 정격, 임피던스 곡선"],
              ["선간 C", "차동모드", "신호 대역과 누설"],
              ["공통모드 초크", "공통모드", "차동 포화·누설 L"],
              ["선–섀시 Y C", "공통모드 리턴", "안전·누설전류·배치"],
            ],
          },
          {
            type: "callout",
            tone: "insight",
            label: "측정 연결",
            title: "전류 프로브로 케이블의 모든 선을 한 번에 감싸면 공통모드 전류를 볼 수 있습니다.",
            text:
              "정상적인 차동 전류는 자속이 상쇄되고, 상쇄되지 않는 합 전류가 공통모드 성분으로 나타납니다.",
          },
          {
            type: "quiz",
            question: "완벽히 균형 잡힌 차동쌍에서 두 선을 함께 전류 프로브로 감싸면 이상적으로 무엇이 보일까요?",
            hint: "두 전류의 방향과 크기를 합하세요.",
            answer: "0에 가까워야 합니다. 실제로 남는 값은 불균형과 공통모드 전류를 나타냅니다.",
          },
        ],
      },
      {
        id: "layout-for-emc",
        title: "PCB 레이아웃으로 EMI 줄이기",
        summary:
          "방사를 만드는 빠른 전류 루프와 기준면 단절, 케이블로 변환되는 공통모드 경로를 레이아웃에서 제어합니다.",
        searchText: "EMI layout loop area stitching via edge radiation filter placement 레이아웃 EMI 루프 스티칭 필터",
        duration: "36분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "EMC 레이아웃의 출발점은 빠른 전류가 닫히는 루프를 작고 연속적으로 만드는 것입니다.",
            text:
              "고속 신호를 연속 기준면 위에 유지하고, 전력 hot loop를 최소화하고, 커넥터 필터를 경계에 배치해 보드 내부 노이즈가 케이블로 넘어가기 전에 막습니다.",
          },
          {
            type: "table",
            title: "문제 구조와 레이아웃 대응",
            columns: ["문제 구조", "물리적 결과", "대응"],
            rows: [
              ["plane slot 횡단", "리턴 우회·큰 루프", "횡단 금지, 리턴 전환 제공"],
              ["긴 switch node", "E-field 결합", "면적·인접 배선 축소"],
              ["보드 가장자리 고속 배선", "fringing field", "안쪽 배선·GND 경계"],
              ["필터와 커넥터 사이 긴 배선", "필터 우회 결합", "경계에 바로 배치"],
              ["리턴 비아 없는 레이어 전환", "공통모드 변환", "인접 stitching/decap"],
            ],
          },
          {
            type: "prose",
            title: "실드와 섀시를 회로로 보기",
            html:
              "<p>실드는 마법의 상자가 아니라 표면 전류가 흐르는 도체입니다. 틈, 접합 임피던스, 케이블 관통부가 성능을 결정합니다. 고주파에서는 긴 pigtail보다 넓고 짧은 360° 접속이 유리합니다.</p><p>신호 GND와 섀시의 연결은 안전, ESD, 공통모드 리턴, 저주파 ground loop 요구를 함께 고려해야 하며 하나의 보편 연결법은 없습니다.</p>",
          },
          {
            type: "callout",
            tone: "warning",
            label: "부품 만능론",
            title: "ferrite bead를 추가하면 항상 좋아지는 것은 아닙니다.",
            text:
              "DC bias에서 임피던스가 낮아질 수 있고, 커패시터와 고Q 공진을 만들며, 필요한 신호·전원 과도응답을 악화할 수 있습니다. 실제 임피던스 곡선과 회로 조건으로 선택합니다.",
          },
          {
            type: "quiz",
            question: "커넥터 EMI 필터를 커넥터에서 멀리 놓으면 왜 효과가 떨어질 수 있을까요?",
            hint: "필터 전후 배선 사이의 기생 결합과 안테나 길이를 생각하세요.",
            answer:
              "필터 앞뒤가 전기장·자기장으로 우회 결합하고, 필터 밖 배선이 이미 안테나처럼 방사하거나 수신할 수 있습니다. 경계에 밀착 배치하는 것이 중요합니다.",
          },
        ],
      },
      {
        id: "precompliance-debug",
        title: "EMC 프리컴플라이언스와 디버깅",
        summary:
          "정식 시험 전에 스펙트럼, 근접장, 전류 프로브와 대조 실험으로 문제 주파수와 결합 경로를 좁힙니다.",
        searchText: "precompliance spectrum analyzer near field probe LISN current probe debugging 프리컴플라이언스 근접장 LISN",
        duration: "38분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "프리컴플라이언스의 목표는 합격 인증이 아니라 실패 위험과 지배 경로를 일찍 찾는 것입니다.",
            text:
              "시험소 조건을 완전히 재현하지 못해도 주파수, 동작 모드, 케이블과 방향에 따른 상대 변화를 기록하면 설계 대안을 빠르게 비교할 수 있습니다.",
          },
          {
            type: "flow",
            title: "EMI 디버깅 루프",
            steps: [
              ["01", "재현", "문제 주파수와 동작 모드를 고정합니다."],
              ["02", "상관", "클록·스위칭 주파수와 고조파를 연결합니다."],
              ["03", "위치", "근접장·전류 프로브로 강한 구조를 찾습니다."],
              ["04", "격리", "케이블, 포트, 블록을 하나씩 바꿉니다."],
              ["05", "대책 검증", "한 변수만 변경하고 dB 변화를 기록합니다."],
            ],
          },
          {
            type: "table",
            title: "도구가 답하는 질문",
            columns: ["도구", "잘 답하는 것", "한계"],
            rows: [
              ["스펙트럼 분석기", "어느 주파수가 강한가", "공간 위치는 직접 모름"],
              ["H-field probe", "어느 전류 루프가 강한가", "절대 방사값과 다름"],
              ["E-field probe", "어느 고 dv/dt 노드가 강한가", "프로브 부하·방향 영향"],
              ["전류 프로브", "어느 케이블 공통모드가 큰가", "대역·클램프 위치 영향"],
              ["LISN", "전도 노이즈를 표준 임피던스로", "정식 조건·안전 필요"],
            ],
          },
          {
            type: "callout",
            tone: "measurement",
            label: "비교 원칙",
            title: "프로브 위치·방향·케이블 배치를 사진으로 고정합니다.",
            text:
              "근접장 측정은 몇 mm와 각도 차이에도 크게 변합니다. 대책 전후를 비교하려면 setup 재현성이 절대값 정확도보다 먼저입니다.",
          },
          {
            type: "quiz",
            question: "근접장 프로브에서 10 dB 줄었다면 정식 방사 시험도 정확히 10 dB 줄었다고 말할 수 있을까요?",
            hint: "근접장과 원거리장의 결합 구조가 같은지 생각하세요.",
            answer:
              "단정할 수 없습니다. 유력한 개선 신호이지만 케이블·섀시·공통모드 변환 등 전체 방사 경로가 달라 정식 조건에서 확인해야 합니다.",
          },
        ],
      },
    ],
  },
];
