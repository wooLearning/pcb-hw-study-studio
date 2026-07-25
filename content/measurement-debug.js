export const measurementDebugParts = [
  {
    id: "part-7",
    number: "07",
    title: "오실로스코프와 측정",
    description: "측정 시스템의 한계와 회로에 주는 영향을 포함해 파형을 읽습니다.",
    chapters: [
      {
        id: "scope-fundamentals",
        title: "오실로스코프가 파형을 만드는 과정",
        summary:
          "프로브에서 입력 감쇠기, 아날로그 대역폭, ADC 샘플링, 메모리와 표시 처리까지 측정 체인을 따라갑니다.",
        searchText: "oscilloscope acquisition ADC front end vertical scale trigger memory depth 오실로스코프 획득 ADC 트리거 메모리",
        duration: "32분",
        level: "입문",
        blocks: [
          {
            type: "key",
            title: "화면의 선은 신호 그 자체가 아니라 측정 시스템을 통과해 재구성된 결과입니다.",
            text:
              "프로브 부하, 아날로그 대역폭, 샘플링, 보간, 트리거와 표시 알고리즘이 모두 관측 파형에 영향을 줍니다.",
          },
          {
            type: "flow",
            title: "한 점이 화면에 오기까지",
            steps: [
              ["01", "프로브", "신호를 감쇠·변환하면서 회로에 부하를 줍니다."],
              ["02", "아날로그 프런트엔드", "범위와 대역폭을 제한합니다."],
              ["03", "ADC", "연속 신호를 이산 시점의 값으로 만듭니다."],
              ["04", "획득 메모리", "시간창과 샘플 간격을 정합니다."],
              ["05", "표시·측정", "보간과 알고리즘으로 파형과 수치를 계산합니다."],
            ],
          },
          {
            type: "table",
            title: "기본 조절기의 의미",
            columns: ["조절", "바꾸는 것", "주의"],
            rows: [
              ["V/div", "입력 범위·분해능", "과범위와 작은 신호 양자화"],
              ["s/div", "관측 시간창", "샘플링률·메모리와 연동"],
              ["trigger level", "반복 파형 정렬 조건", "문제 이벤트를 숨길 수 있음"],
              ["coupling", "DC/AC/GND 입력 경로", "AC coupling의 저주파 왜곡"],
              ["bandwidth limit", "고주파 노이즈 제한", "실제 spike도 함께 숨김"],
            ],
          },
          {
            type: "callout",
            tone: "measurement",
            label: "첫 설정",
            title: "먼저 전체를 보고, 그 다음 시간과 전압 범위를 좁힙니다.",
            text:
              "처음부터 확대하면 느린 droop, burst, 간헐 이벤트를 놓칠 수 있습니다. 긴 시간창과 persistence로 패턴을 찾은 뒤 세부 에지를 확대합니다.",
          },
          {
            type: "quiz",
            question: "V/div를 너무 크게 설정해 작은 리플이 화면 몇 픽셀에만 나타나면 어떤 문제가 생길까요?",
            hint: "ADC 입력 범위와 양자화 분해능을 생각하세요.",
            answer:
              "신호가 ADC 범위의 작은 부분만 사용해 유효 분해능과 SNR이 나빠집니다. 과범위 없이 신호가 화면을 충분히 채우도록 설정합니다.",
          },
        ],
      },
      {
        id: "bandwidth-sampling",
        title: "대역폭·샘플링·에일리어싱",
        summary:
          "아날로그 대역폭과 샘플링률은 다른 제한이며, 둘을 구분해야 느린 가짜 파형과 누락된 에지를 피할 수 있습니다.",
        searchText: "bandwidth sample rate Nyquist aliasing memory depth interpolation 대역폭 샘플링 나이퀴스트 에일리어싱",
        duration: "36분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "대역폭은 아날로그 성분을 얼마나 통과시키는지, 샘플링률은 시간을 얼마나 촘촘히 찍는지 정합니다.",
            text:
              "샘플링률만 높아도 프런트엔드가 감쇠한 성분은 복구할 수 없고, 대역폭만 넓어도 샘플이 부족하면 에일리어싱이 생깁니다.",
          },
          {
            type: "formula",
            title: "측정 상승시간의 RSS 근사",
            expression: "tr_meas ≈ √(tr_signal² + tr_scope² + tr_probe²)",
            meaning: "각 요소가 유사한 단일극 응답일 때 사용하는 근사로, 측정 시스템이 에지를 느리게 보이게 함을 보여줍니다.",
            variables: [
              ["tr_meas", "표시된 상승시간 [s]"],
              ["tr_signal", "실제 신호 상승시간 [s]"],
              ["tr_scope", "스코프 자체 상승시간 [s]"],
              ["tr_probe", "프로브 상승시간 [s]"],
            ],
          },
          {
            type: "figure",
            title: "에일리어싱이 만드는 느린 가짜 파형",
            src: "assets/diagrams/sampling-aliasing.svg",
            alt: "빠른 사인파를 드문 샘플점으로 측정해 더 느린 사인파처럼 연결되는 과정",
            caption:
              "샘플 간 신호가 여러 번 변해도 점만 보면 느린 주파수처럼 보일 수 있습니다. timebase와 sample rate를 바꿔 진위를 확인합니다.",
          },
          {
            type: "callout",
            tone: "warning",
            label: "검출법",
            title: "파형이 의심되면 시간축을 바꿔 같은 주파수로 남는지 확인합니다.",
            text:
              "에일리어싱은 sample rate 변화에 따라 모양과 주파수가 달라질 수 있습니다. peak detect, 더 높은 sample rate와 적절한 anti-aliasing 조건을 사용합니다.",
          },
          {
            type: "calculator",
            calculator: "scope-rise-time",
            title: "오실로스코프 상승시간 계산기",
            description:
              "아날로그 대역폭에서 장비 자체의 10–90% 상승시간을 0.35/BW 근사로 계산합니다.",
            fields: [
              { name: "bandwidth", label: "오실로스코프 대역폭", unit: "MHz", value: 350 },
            ],
            initialNote: "프로브 대역폭과 실제 신호 상승시간은 별도로 RSS 합성해야 합니다.",
          },
          {
            type: "quiz",
            question: "메모리 깊이가 충분하지 않으면 긴 시간창에서 어떤 일이 생길까요?",
            hint: "샘플링률 = 저장 샘플 수 / 시간창 관계를 생각하세요.",
            answer:
              "장비가 샘플링률을 낮추거나 데이터를 압축해 빠른 이벤트를 놓칠 수 있습니다. 표시된 실제 sample rate를 확인해야 합니다.",
          },
        ],
      },
      {
        id: "probe-grounding",
        title: "프로브와 접지: 측정이 회로를 바꾸는 순간",
        summary:
          "프로브의 입력 저항·커패시턴스와 접지선 인덕턴스가 DUT와 새 회로를 만들며, 안전한 기준 연결이 측정의 전제입니다.",
        searchText: "probe loading ground lead inductance spring ground differential probe safety 접지선 프로브부하 스프링그라운드",
        duration: "42분",
        level: "필수",
        blocks: [
          {
            type: "key",
            title: "프로브 팁과 접지 리드는 측정 노드에 병렬 R·C와 직렬 L을 추가합니다.",
            text:
              "고임피던스 노드는 프로브 C에 의해 느려지고, 긴 접지 리드는 프로브 입력 C와 공진해 실제에 없는 링잉을 만들며 주변 자기장을 안테나처럼 받습니다.",
          },
          {
            type: "figure",
            title: "긴 접지 클립과 짧은 ground spring",
            src: "assets/diagrams/probe-ground-loop.svg",
            alt: "긴 프로브 접지선이 큰 루프와 기생 인덕턴스를 만드는 경우와 짧은 스프링 접지가 작은 루프를 만드는 경우",
            caption:
              "같은 테스트 포인트에서도 접지 루프가 다르면 관측되는 spike와 ringing이 크게 달라질 수 있습니다.",
          },
          {
            type: "formula",
            title: "프로브 접지 루프의 공진 근사",
            expression: "fring ≈ 1 / (2π√(Lground·Cin))",
            meaning: "접지 리드 인덕턴스가 커질수록 공진 주파수가 내려와 화면에 가짜 링잉이 보이기 쉬워집니다.",
            variables: [
              ["Lground", "접지 경로 기생 인덕턴스 [H]"],
              ["Cin", "프로브·입력 커패시턴스 [F]"],
            ],
          },
          {
            type: "callout",
            tone: "danger",
            label: "감전·장비 손상 위험",
            title: "벤치 오실로스코프의 프로브 GND 클립은 보통 보호접지와 연결되어 있습니다.",
            text:
              "비절연 고전압·mains·half-bridge switch node 등에 임의로 연결하면 단락, 아크, 감전과 장비 파손이 발생할 수 있습니다. 회로의 접지 구조와 정격을 확인하고 적절한 고전압 차동 프로브·절연 측정 방법을 사용하세요.",
          },
          {
            type: "callout",
            tone: "measurement",
            label: "가짜 링잉 판별",
            title: "접지선을 짧게 하거나 케이블 위치를 바꿔 파형이 변하는지 봅니다.",
            text:
              "링잉 주파수·크기가 접지 길이와 케이블 위치에 따라 달라지면 측정 루프가 원인일 가능성이 큽니다. DUT의 실제 문제와 구분해 기록합니다.",
          },
          {
            type: "quiz",
            question: "긴 접지선을 짧게 했더니 링잉 주파수가 높아지고 크기가 줄었습니다. 무엇을 의심해야 할까요?",
            hint: "Lground가 줄면 LC 공진이 어떻게 변할까요?",
            answer:
              "프로브 접지 인덕턴스와 입력 커패시턴스가 만든 측정 아티팩트를 강하게 의심할 수 있습니다. 더 짧은 ground spring과 적절한 프로브로 확인합니다.",
          },
        ],
      },
      {
        id: "practical-measurements",
        title: "전원 리플·차동·전류 측정",
        summary:
          "작은 전원 리플, 접지 기준이 다른 두 점, 빠른 전류를 측정할 때 필요한 연결과 한계를 정리합니다.",
        searchText: "power rail ripple differential measurement current probe shunt coax 50 ohm 전원리플 차동측정 전류프로브",
        duration: "38분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "측정하려는 양과 공통모드 범위, 대역폭, 허용 부하를 먼저 정한 뒤 프로브를 고릅니다.",
            text:
              "작은 차동 신호 위에 큰 공통모드가 있으면 두 채널 빼기만으로 충분하지 않을 수 있고, 션트 전류 측정은 회로에 저항과 인덕턴스를 삽입합니다.",
          },
          {
            type: "table",
            title: "측정 방법 비교",
            columns: ["목적", "방법", "핵심 한계"],
            rows: [
              ["전원 리플", "spring ground, AC coupling, BW limit 병행", "DC offset, 루프, 필터 조건"],
              ["고속 차동", "차동 프로브", "공통모드 범위·CMRR 대 주파수"],
              ["저주파 차동", "절연 입력 또는 적절한 DMM", "절연 정격·대역폭"],
              ["전류 파형", "전류 프로브", "대역폭, droop, 포화, degauss"],
              ["션트 전류", "Kelvin + 차동 측정", "삽입 손실·공통모드"],
            ],
          },
          {
            type: "prose",
            title: "두 채널을 빼는 측정의 함정",
            html:
              "<p>두 passive probe의 gain·delay·주파수 응답이 완전히 같지 않으면 큰 공통모드가 차동 오차로 변환됩니다. 각 채널이 스코프 GND를 공유한다는 사실도 바뀌지 않습니다.</p><p>필요한 공통모드 전압과 주파수에서 CMRR이 보장되는 차동 프로브를 사용하고, 정격과 derating을 확인합니다.</p>",
          },
          {
            type: "callout",
            tone: "measurement",
            label: "기록 습관",
            title: "파형 캡처에 probe, bandwidth, sample rate, coupling과 측정 위치를 함께 남깁니다.",
            text:
              "설정이 없는 스크린샷은 재현할 수 없습니다. 특히 20 MHz bandwidth limit 적용 여부와 접지 방법은 리플 수치를 크게 바꿉니다.",
          },
          {
            type: "quiz",
            question: "전원 리플이 bandwidth limit를 켰을 때 줄었다면 어느 값이 ‘진짜’일까요?",
            hint: "측정 목적이 저주파 ripple인지 고주파 spike까지 포함한 전체인지 구분하세요.",
            answer:
              "둘 다 정의된 조건에서의 값입니다. 사양이 요구하는 대역폭 조건으로 판정하고, 원인 분석에서는 제한 전후를 함께 봐 저주파 ripple과 고주파 spike를 분리합니다.",
          },
        ],
      },
    ],
  },
  {
    id: "part-8",
    number: "08",
    title: "보드 검증과 디버깅",
    description: "전원을 넣기 전부터 기능·신뢰성 시험까지 증거 기반으로 좁혀갑니다.",
    chapters: [
      {
        id: "pre-power-review",
        title: "전원 인가 전 검토",
        summary:
          "데이터시트, 회로도, 레이아웃, BOM과 실물 보드를 연결해 파괴적인 실수를 전원 전에 찾습니다.",
        searchText: "pre power inspection schematic review BOM polarity short resistance 육안검사 전원인가전 단락 극성",
        duration: "28분",
        level: "필수",
        blocks: [
          {
            type: "key",
            title: "가장 안전한 고장은 아직 전원을 넣지 않아 아무것도 타지 않은 고장입니다.",
            text:
              "부품 방향, 값, 납땜 브리지, 미실장, 금속 이물, 전원–GND 저항과 예상 diode path를 확인한 뒤 전류 제한 전원을 준비합니다.",
          },
          {
            type: "flow",
            title: "무전원 검사 순서",
            steps: [
              ["01", "문서 기준", "보드 revision, BOM, 회로도와 변경 이력을 고정합니다."],
              ["02", "육안", "극성, pin 1, 브리지, tombstone, 손상을 봅니다."],
              ["03", "연속성", "주요 GND, fuse, connector path를 확인합니다."],
              ["04", "저항", "각 rail–GND의 값과 충전 거동을 기록합니다."],
              ["05", "인가 계획", "rail 순서, current limit와 중단 기준을 정합니다."],
            ],
          },
          {
            type: "table",
            title: "육안 검사의 고장 단서",
            columns: ["관찰", "가능한 원인", "다음 확인"],
            rows: [
              ["IC 방향 불일치", "assembly 데이터/수작업 오류", "pin 1과 회로도"],
              ["커패시터 파손", "기계 응력·리플·역극성", "rail 저항과 부품 정격"],
              ["BGA 주변 solder ball", "reflow·paste·handling", "X-ray·단락"],
              ["국부 변색", "과열·오염", "저항·열화상"],
              ["미세 브리지", "paste·mask·rework", "현미경·continuity"],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "저항 해석",
            title: "낮은 rail 저항이 곧 단락이라는 뜻은 아닙니다.",
            text:
              "저전압 고성능 코어는 정상적으로 낮은 저항을 보일 수 있고 커패시터 충전 때문에 값이 변합니다. golden board, 예상 부하와 diode mode 방향을 비교합니다.",
          },
          {
            type: "quiz",
            question: "DMM으로 rail–GND 저항이 처음 낮았다가 점점 올라가면 무엇을 먼저 생각할 수 있을까요?",
            hint: "DMM의 시험 전류가 보드 커패시터에 미치는 영향을 생각하세요.",
            answer:
              "커패시터가 충전되며 표시 저항이 올라가는 정상 거동일 수 있습니다. 값의 시간 변화와 반대 극성, 동일 양품 보드를 비교합니다.",
          },
        ],
      },
      {
        id: "controlled-bringup",
        title: "전류 제한 전원 인가와 기본 생명 신호",
        summary:
          "낮은 위험으로 전원을 올리고 rail, current, thermal, clock, reset 순서로 보드의 생명 신호를 확인합니다.",
        searchText: "bring up current limit power sequencing rail clock reset thermal camera 전원인가 current limit 클록 리셋",
        duration: "34분",
        level: "필수",
        blocks: [
          {
            type: "key",
            title: "전원 인가는 실험입니다. 예상값, 제한값, 중단 조건을 먼저 적습니다.",
            text:
              "가능하면 rail을 분리하고 낮은 current limit에서 시작해 소비전류와 발열을 관찰합니다. ‘일단 켜본다’는 디버깅 정보를 줄이고 손상을 키웁니다.",
          },
          {
            type: "figure",
            title: "안전한 보드 bring-up 흐름",
            src: "assets/diagrams/bringup-flow.svg",
            alt: "검사, 저항 확인, 전류 제한 인가, 전원 rail, clock, reset, 인터페이스 확인과 중단 조건이 있는 흐름도",
            caption:
              "각 단계의 예상 범위를 벗어나면 다음 단계로 진행하지 않고 전원을 끈 뒤 원인을 분리합니다.",
          },
          {
            type: "flow",
            title: "첫 60초 관찰",
            steps: [
              ["01", "입력 전류", "limit 도달과 비정상 증가를 즉시 확인합니다."],
              ["02", "핵심 rail", "전압, rise, sequence, ripple을 봅니다."],
              ["03", "온도", "손가락 대신 열화상·온도계로 hot spot을 찾습니다."],
              ["04", "reset·enable", "정상 논리 레벨과 timing을 확인합니다."],
              ["05", "clock", "진폭·주파수·startup을 짧은 루프로 측정합니다."],
            ],
          },
          {
            type: "callout",
            tone: "danger",
            label: "즉시 중단",
            title: "current limit 고정, 냄새·연기, 빠른 국부 발열, 음의 rail 또는 정격 초과가 보이면 전원을 끕니다.",
            text:
              "전원을 유지한 채 원인을 찾으려 하지 말고 잔류 전하를 방전한 뒤 무전원 저항과 열 발생 경로를 분리합니다.",
          },
          {
            type: "quiz",
            question: "모든 rail이 정상인데 MCU가 동작하지 않으면 다음 두 신호로 무엇을 먼저 볼까요?",
            hint: "디지털 시스템의 기본 생명 신호입니다.",
            answer:
              "clock과 reset입니다. clock source의 startup·진폭·주파수, reset의 polarity·hold time·release timing을 확인한 뒤 boot strap과 debug interface로 넘어갑니다.",
          },
        ],
      },
      {
        id: "interface-functional-test",
        title: "클록·리셋·통신과 기능 시험",
        summary:
          "전기적 파형과 프로토콜 의미를 분리해 확인하고, 단순 loopback에서 시스템 기능까지 시험 범위를 넓힙니다.",
        searchText: "UART SPI I2C CAN USB clock reset protocol decoder logic analyzer 기능시험 통신 인터페이스",
        duration: "36분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "프로토콜 디코더가 문자를 보여줘도 전기적 마진이 충분하다는 뜻은 아닙니다.",
            text:
              "먼저 전압 레벨, 에지, ringing, setup/hold와 기준면을 보고, 그 다음 프레임·주소·CRC·재시도 같은 프로토콜 의미를 봅니다.",
          },
          {
            type: "table",
            title: "인터페이스별 첫 관찰",
            columns: ["대상", "전기적 확인", "프로토콜 확인"],
            rows: [
              ["UART", "idle level, baud, rise/fall", "frame, parity, baud mismatch"],
              ["SPI", "CPOL/CPHA, CS timing, ringing", "command, dummy cycle, bit order"],
              ["I²C", "pull-up, rise time, level", "ACK/NACK, address, arbitration"],
              ["CAN", "차동 진폭, termination, common mode", "bit timing, error frame"],
              ["USB", "VBUS, D+/D− 대칭, 연결", "enumeration, descriptor, retry"],
            ],
          },
          {
            type: "flow",
            title: "시험 복잡도 올리기",
            steps: [
              ["01", "정적", "rail, strap, idle level을 확인합니다."],
              ["02", "로컬", "GPIO toggle, loopback, test pattern을 사용합니다."],
              ["03", "단일 링크", "한 인터페이스의 정상·오류 응답을 봅니다."],
              ["04", "동시 동작", "전원·열·EMI가 겹치는 부하를 만듭니다."],
              ["05", "경계 조건", "전압·온도·속도·케이블 편차를 확장합니다."],
            ],
          },
          {
            type: "callout",
            tone: "measurement",
            label: "도구 선택",
            title: "전기적 문제는 오실로스코프, 긴 프로토콜 흐름은 로직 분석기와 로그가 유리합니다.",
            text:
              "한 도구의 디코드 결과에만 의존하지 말고 동일 이벤트를 firmware log, bus waveform과 상태 레지스터로 교차 확인합니다.",
          },
          {
            type: "quiz",
            question: "I²C에서 NACK가 보일 때 pull-up 저항과 rise time을 확인해야 하는 이유는 무엇일까요?",
            hint: "논리 1이 능동 구동이 아니라 저항을 통한 충전으로 만들어집니다.",
            answer:
              "버스 커패시턴스와 pull-up이 RC 상승시간을 정합니다. 너무 느리면 수신 임계값을 제때 넘지 못해 프로토콜 오류처럼 보일 수 있습니다.",
          },
        ],
      },
      {
        id: "esd-eos-protection",
        title: "ESD와 EOS, 보호소자의 배치 원리",
        summary:
          "짧고 높은 정전기 방전과 비교적 긴 과전기 스트레스를 구분하고, 보호소자가 실제 전류 경로를 만들도록 배치합니다.",
        searchText: "ESD EOS TVS clamp surge IEC 61000-4-2 protection placement 정전기 과전압 보호소자 배치",
        duration: "34분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "보호소자의 부품명보다 ‘유입점 → 클램프 → 기준면’ 전류 경로가 더 중요합니다.",
            text:
              "TVS가 커넥터에서 멀거나 접지 비아까지 경로가 길면 배선의 기생 인덕턴스 때문에 클램프 전압이 높아져, 보호하려던 IC 쪽으로 방전 전류가 흐를 수 있습니다.",
          },
          {
            type: "table",
            title: "ESD와 EOS를 구분하는 관점",
            columns: ["구분", "ESD", "EOS"],
            rows: [
              ["대표 원인", "인체·케이블·물체의 정전기 방전", "오배선, 전원 이상, 래치업, 과전류"],
              ["시간 특성", "매우 빠른 상승과 짧은 펄스", "µs부터 수초 이상까지 다양"],
              ["주요 손상", "입력 보호구조 천공·국부 열화", "넓은 영역 과열·금속 배선 손상"],
              ["대응", "짧은 우회 경로, 차폐, TVS, 필터", "전류 제한, fuse, OVP, thermal shutdown"],
            ],
          },
          {
            type: "flow",
            title: "커넥터 경계에서의 보호 순서",
            steps: [
              ["01", "유입점", "외부에 노출된 핀과 케이블 방전 경로를 식별합니다."],
              ["02", "즉시 우회", "TVS를 커넥터 가까이에 두고 짧고 넓게 기준면으로 연결합니다."],
              ["03", "잔류 제한", "series R·ferrite·RC로 IC에 도달하는 전류와 에지를 줄입니다."],
              ["04", "민감 회로", "클램프 뒤쪽에 배치하고 보호 전류 경로와 겹치지 않게 합니다."],
              ["05", "시험", "정상 동작, 오동작, latch-up, 영구 손상을 각각 판정합니다."],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "기생 인덕턴스",
            title: "짧은 펄스에서는 몇 nH의 배선도 큰 추가 전압을 만듭니다.",
            text:
              "보호 경로 전압은 TVS의 정적 클램프 전압만이 아니라 L·di/dt까지 포함합니다. 긴 trace와 단일 먼 접지 비아를 피하고, 반환 경로를 도면에 직접 그려 검토합니다.",
          },
          {
            type: "quiz",
            question: "TVS 정격이 충분한데도 IC가 ESD 시험에서 손상된다면 레이아웃에서 무엇부터 확인할까요?",
            hint: "방전 전류가 가장 먼저 만나는 경로와 그 경로의 인덕턴스를 생각하세요.",
            answer:
              "커넥터에서 TVS까지의 거리, TVS에서 chassis/ground 기준면까지의 경로, 비아 수와 루프 면적을 먼저 봅니다. 보호소자를 우회해 IC로 가는 더 낮은 임피던스 경로가 없는지도 확인합니다.",
          },
        ],
      },
      {
        id: "thermal-derating-worst-case",
        title: "열 설계·디레이팅·최악조건 분석",
        summary:
          "상온의 한 대만 통과시키는 대신 손실, 열경로, 공차와 환경 편차를 함께 계산해 설계 마진을 확인합니다.",
        searchText: "thermal derating worst case tolerance temperature voltage bias junction θJA 열설계 디레이팅 최악조건 공차",
        duration: "40분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "정격 안에 있다는 것과 충분한 수명·마진이 있다는 것은 다릅니다.",
            text:
              "부품 손실과 열경로, 주변온도, 통풍, PCB 구리 면적, 부품 공차, DC bias와 온도 계수를 함께 고려해야 양산 편차와 수명 열화를 견딜 수 있습니다.",
          },
          {
            type: "formula",
            title: "1차 접합온도 추정",
            expression: "Tj ≈ Ta + P · θJA",
            meaning:
              "데이터시트와 동일한 시험 보드·경계조건에 가까울 때 쓰는 거친 추정입니다. 실제 보드에서는 ΨJT, case 온도, 열 시뮬레이션과 실측으로 보정합니다.",
            variables: [
              ["Tj", "접합온도 [°C]"],
              ["Ta", "주변온도 [°C]"],
              ["P", "부품 내부 손실 [W]"],
              ["θJA", "접합–주변 열저항 [°C/W]"],
            ],
          },
          {
            type: "table",
            title: "최악조건에 포함할 편차",
            columns: ["항목", "숨은 변화", "확인 방법"],
            rows: [
              ["MLCC", "공차·온도·DC bias로 유효 C 감소", "제조사 bias curve와 실측"],
              ["저항", "초기 공차·TCR·자기발열", "corner 계산과 온도 sweep"],
              ["MOSFET", "RDS(on), Qg, threshold의 온도 편차", "손실 worst case와 SOA"],
              ["레귤레이터", "입출력·부하·주파수·보상 편차", "line/load transient와 안정도"],
              ["PCB 열경로", "구리 면적·비아·airflow·enclosure", "열화상과 온도센서 상관"],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "θJA 해석",
            title: "데이터시트의 θJA를 모든 보드에 통하는 부품 고유상수처럼 쓰지 않습니다.",
            text:
              "θJA는 시험 보드, 구리 면적, 자세와 공기 흐름의 영향을 크게 받습니다. 계산값 하나 대신 측정 지점, 방사율, 정상상태 도달 시간과 환경을 기록합니다.",
          },
          {
            type: "quiz",
            question: "정격 10 µF MLCC를 회로에 넣었는데 동작 중 유효 용량이 훨씬 작을 수 있는 이유는 무엇일까요?",
            hint: "X7R 같은 유전체의 DC bias와 온도 특성을 생각하세요.",
            answer:
              "초기 공차뿐 아니라 인가 DC 전압, 온도와 노화가 용량을 낮출 수 있습니다. 실제 패키지·전압 조건의 제조사 곡선을 확인하고 필요한 유효 용량으로 검증합니다.",
          },
        ],
      },
      {
        id: "design-for-debug",
        title: "측정과 격리를 위한 설계",
        summary:
          "테스트 포인트, 0 Ω 옵션과 분리 가능한 전원·신호 경계를 넣어 첫 보드에서도 원인을 빠르게 좁힙니다.",
        searchText: "design for debug DFT test point 0 ohm jumper series resistor shunt rail isolation 테스트포인트 디버그 설계",
        duration: "30분",
        level: "실무 연결",
        blocks: [
          {
            type: "key",
            title: "측정할 수 없는 노드는 검증할 수 없고, 분리할 수 없는 블록은 디버깅 비용을 키웁니다.",
            text:
              "회로도 작성 단계에서 전원 rail, clock, reset, 주요 bus와 전류 경로에 접근점을 계획하고, 리워크 가능한 옵션을 배치합니다.",
          },
          {
            type: "table",
            title: "작은 부품이 만드는 큰 디버그 여유",
            columns: ["요소", "용도", "배치 포인트"],
            rows: [
              ["test point", "전압·파형·continuity 측정", "짧은 ground 동반, 프로브 접근 공간"],
              ["0 Ω link", "블록 분리·전류계 삽입·구성 변경", "rail 또는 신호 경계"],
              ["series R footprint", "slew·termination 튜닝", "구동기 가까이"],
              ["shunt footprint", "전류 측정", "Kelvin sense와 정격 고려"],
              ["boot/debug header", "복구·로그·boundary scan", "핀 보호와 명확한 기준 GND"],
            ],
          },
          {
            type: "flow",
            title: "회로도에서 검증 포인트 고르기",
            steps: [
              ["01", "전원", "입력, 각 regulator 출력, enable와 power-good를 표시합니다."],
              ["02", "생명 신호", "clock, reset, boot strap과 debug port를 확보합니다."],
              ["03", "경계", "기능 블록 사이에 분리·주입 가능한 지점을 둡니다."],
              ["04", "고속 신호", "stub를 만들지 않는 관측 구조와 probe footprint를 검토합니다."],
              ["05", "기구 검토", "실제 프로브 팁과 ground spring이 닿는지 3D 공간을 확인합니다."],
            ],
          },
          {
            type: "callout",
            tone: "measurement",
            label: "측정 루프",
            title: "고속 테스트 포인트에는 신호점만큼 가까운 기준 GND가 중요합니다.",
            text:
              "멀리 있는 GND에 긴 클립을 연결하면 큰 루프가 만들어집니다. 신호와 기준을 한 쌍으로 보고 프로브 헤드의 실제 형상을 기준으로 배치합니다.",
          },
          {
            type: "quiz",
            question: "고속 clock trace 중간에 큰 원형 test pad를 무조건 추가하면 안 되는 이유는 무엇일까요?",
            hint: "패드가 만드는 국부 임피던스 변화와 stub를 생각하세요.",
            answer:
              "패드와 분기는 커패시턴스·stub를 추가해 반사와 대역폭 저하를 만들 수 있습니다. 전용 probe footprint, 작은 패드, 직렬 관측 위치 또는 수신단 접근처럼 신호 무결성을 함께 고려합니다.",
          },
        ],
      },
      {
        id: "hypothesis-debugging",
        title: "가설 기반 디버깅과 고장 격리",
        summary:
          "증상에서 원인을 바로 단정하지 않고, 관측 가능한 예측을 가진 가설을 세워 한 변수씩 줄여갑니다.",
        searchText: "debug hypothesis isolation binary search fault tree A B test golden board 가설 디버깅 고장격리 원인트리",
        duration: "38분",
        level: "핵심",
        blocks: [
          {
            type: "key",
            title: "좋은 가설은 ‘맞다면 무엇이 보여야 하는가’와 ‘틀리면 무엇이 달라야 하는가’를 말할 수 있습니다.",
            text:
              "‘노이즈 같다’보다 ‘1.2 V rail의 200 mV droop가 reset threshold를 넘겨 재부팅한다’가 측정 가능하고 반증 가능한 가설입니다.",
          },
          {
            type: "flow",
            title: "증거 루프",
            steps: [
              ["01", "증상 정의", "언제, 얼마나 자주, 어떤 조건에서 실패하는지 수치화합니다."],
              ["02", "경계 분할", "전원/클록/리셋/통신/firmware 중 범위를 나눕니다."],
              ["03", "가설", "원인과 관측 예측을 한 문장으로 씁니다."],
              ["04", "최소 실험", "한 변수만 바꾸고 pass/fail 기준을 정합니다."],
              ["05", "업데이트", "결과와 원자료를 남기고 다음 가설로 이동합니다."],
            ],
          },
          {
            type: "table",
            title: "고장 격리 도구",
            columns: ["방법", "효과", "주의"],
            rows: [
              ["golden board 비교", "정상 범위 기준", "revision·설정 동일성"],
              ["A/B 부품 교환", "부품/보드 원인 분리", "교환 중 새 손상 방지"],
              ["기능 block disable", "결합 경로 축소", "동작 조건 변화 기록"],
              ["주파수·slew 변경", "SI/EMI 상관 확인", "timing 영향 분리"],
              ["전압·온도 sweep", "마진·경계 노출", "정격과 안전"],
            ],
          },
          {
            type: "callout",
            tone: "warning",
            label: "인지 편향",
            title: "처음 발견한 이상 파형이 근본 원인이라고 가정하지 않습니다.",
            text:
              "그 파형이 실패와 시간적으로 상관되고, 의도적으로 바꾸면 실패율도 따라 변하는지 확인합니다. 결과가 안 맞으면 가설을 버립니다.",
          },
          {
            type: "quiz",
            question: "커패시터를 추가하니 재부팅이 사라졌다면 ‘전원 노이즈가 원인’이 확정될까요?",
            hint: "커패시터가 reset timing, startup, regulator stability에도 영향을 줄 수 있습니다.",
            answer:
              "아직 아닙니다. 전원 droop가 실제로 줄고 reset event와 상관되는지, 다른 timing 변화가 원인이 아닌지 추가 측정으로 분리해야 합니다.",
          },
        ],
      },
    ],
  },
];
