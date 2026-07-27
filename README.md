# PCB HW Study Studio

회로이론의 전하·에너지에서 출발해 전자기장, PCB 구조, 신호·전원 무결성, EMC, 오실로스코프 계측, 보드 검증까지 하나의 물리 시스템으로 연결하는 한국어 인터랙티브 가이드북입니다.

공개 사이트: [https://woolearning.github.io/pcb-hw-study-studio/](https://woolearning.github.io/pcb-hw-study-studio/)

## 학습 시스템

- 12개 Part, 정확히 61개 Lesson
- 모든 Lesson의 공통 흐름: 질문 → 한 문장 답 → 직관 → 물리 원리 → 수식과 성립 조건 → PCB에서 보이는 모습 → 측정 → 실패 사례 → 자가 점검
- 38개 전용 기술 다이어그램을 포함해 모든 Lesson에 최소 1개의 의미 있는 시각자료 제공
- RC 과도응답, RLC 고유응답, 푸리에 합성, 전송선 반사, PDN 목표 임피던스, 프로브 로딩, 에일리어싱 등 12개 정량 2D Lab
- 리턴 경로, 포인팅 벡터, 비아 층전환, 프로브 접지 루프를 다루는 4개 Three.js 3D Lab
- 개념 검색, Part 접기/펼치기, 북마크, 학습 완료 기록, 페이지 목차, 인쇄 레이아웃
- 키보드·스크린리더·reduced-motion·모바일 학습 경로를 고려한 반응형 UI

3D Lab은 로컬에 고정한 Three.js 모듈만 사용합니다. WebGL을 사용할 수 없거나 초기화가 실패해도 검토된 PNG와 텍스트 설명으로 같은 핵심 개념을 학습할 수 있습니다.

## 로컬 실행

Node.js 22 이상이 필요합니다.

```powershell
npm ci
npm run serve
```

브라우저에서 `http://127.0.0.1:4173/`을 엽니다. 미리보기 서버는 캐시를 끄고 정적 파일만 제공하므로 수정 후 새로고침하면 됩니다.

## 검증

```powershell
npm run vendor:three
npm run audit:content
npm test
```

- `vendor:three`: `package-lock.json`에 고정된 Three.js 런타임과 라이선스를 로컬 배포 파일로 동기화합니다.
- `audit:content`: 61개 Lesson의 목표, 서술 깊이, 시각자료, 수식 조건, 측정 절차, 출처와 안전 경고를 검사합니다.
- `npm test`: 렌더링, 검색, 상태 저장, 2D/3D 모델, 접근성, 반응형 레이아웃과 fallback을 검증합니다.

GitHub Pages workflow도 Node.js 22에서 같은 세 명령을 통과한 저장소 루트만 배포합니다.

## 출처와 안전 원칙

각 Lesson은 대학 공개 교재, 표준기관 문서, 계측기·반도체 제조사의 공식 기술자료처럼 추적 가능한 출처를 연결합니다. 수식에는 적용 조건과 모델 한계를 함께 적고, 3D 장선·전류 분포는 정량 full-wave 해석이 아닌 공간 관계 학습 모델임을 명시합니다.

이 자료는 원리 학습과 검증 사고법을 위한 가이드입니다. 실제 회로 작업에서는 사용 장비의 안전 등급, 부품 데이터시트, 회사 절차와 적용 표준이 우선합니다. 특히 DMM 전류 단자의 병렬 연결, 접지형 오실로스코프 ground lead의 high-side·mains 연결, 정격을 넘는 powered DUT 계측을 하지 마세요.
