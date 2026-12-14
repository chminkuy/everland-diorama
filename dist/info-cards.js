// Rich Korean metadata for Everland attractions, wildlife species, and landmarks.

export const ANIMAL_KIND_TO_CARD = {
  pandaSit: 'panda',
  pandaWalk: 'panda',
  redPanda: 'redPanda',
  giraffe: 'giraffe',
  elephant: 'elephant',
  lionMale: 'lion',
  lioness: 'lion',
  tiger: 'tiger',
  zebra: 'zebra',
  rhino: 'rhino',
  flamingo: 'flamingo'
}

export const RIDE_INDEX_TO_CARD = [
  'texpress',
  'thunderfalls',
  'columbus',
  'amazon',
  'spacewheel',
  'skycruise'
]

export const MARKER_VIEW_TO_CARD = {
  1: 'fourseasons',
  2: 'texpress',
  3: 'magictree',
  4: 'lostvalley',
  9: 'pandaworld',
  11: 'texpress',
  12: 'thunderfalls',
  13: 'columbus',
  14: 'amazon',
  15: 'spacewheel',
  16: 'skycruise'
}

export const INFO_CARDS = {
  // 8 Attractions (6 main animated rides + Royal Jubilee Carousel & Rolling X-Train)
  texpress: {
    category: '유러피언 어드벤처 · 어트랙션',
    name: '티익스프레스',
    spec: '최고 높이 56m · 낙하각 77° · 104km/h',
    desc: '남쪽 산비탈 지형을 따라 세워진 목재 롤러코스터로, 77도 급강하와 12번의 에어타임 언덕이 짜릿한 스릴을 선사합니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', view: 11 },
      { label: '1인칭 탑승', icon: 'coaster', tour: 'coaster', primary: true }
    ]
  },
  thunderfalls: {
    category: '매직랜드 · 어트랙션',
    name: '썬더폴스',
    spec: '낙하 높이 20m · 낙하각 45° · 백워드 드롭',
    desc: '붉은 협곡 수로를 따라 역방향 낙하와 20m 대형 본 낙하를 거치며 시원한 물보라를 일으키는 급류 플룸라이드입니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', view: 12, primary: true }
    ]
  },
  columbus: {
    category: '아메리칸 어드벤처 · 어트랙션',
    name: '콜럼버스 대탐험',
    spec: '최고 높이 33m · 최대 경사 75°',
    desc: '거대한 탐험 범선이 33m 상공까지 시원하게 진자 운동하며 아메리칸 어드벤처 상공에 아찔한 무중력감을 선사합니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', view: 13, primary: true }
    ]
  },
  amazon: {
    category: '주토피아 · 어트랙션',
    name: '아마존 익스프레스',
    spec: '급류 수로 580m · 10인승 원형 보트',
    desc: '밀림 바위 수로의 거센 물살과 소용돌이를 따라 원형 보트가 빙글빙글 회전하며 달리는 주토피아의 인기 급류 탐험입니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', view: 14, primary: true }
    ]
  },
  spacewheel: {
    category: '매직랜드 · 랜드마크 어트랙션',
    name: '우주관람차',
    spec: '높이 54m · 파크 360° 파노라마',
    desc: '포시즌스 가든과 에버랜드 분지 전체를 한눈에 내려다보는 54m 대관람차로, 밤이면 은은한 조명 링이 밤하늘을 수놓습니다.',
    actions: [
      { label: '가까이 보기', icon: 'wheel', view: 15, primary: true }
    ]
  },
  skycruise: {
    category: '글로벌페어–매직랜드 · 곤돌라',
    name: '스카이크루즈',
    spec: '계곡 횡단 케이블 · 상공 파노라마',
    desc: '글로벌페어 능선에서 축제 분지까지 산자락 계곡 상공을 가로지르며 파크 전경을 여유롭게 조망하는 곤돌라입니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', view: 16 },
      { label: '1인칭 탑승', icon: 'cable', tour: 'gondola', primary: true }
    ]
  },
  carousel: {
    category: '매직랜드 · 패밀리 어트랙션',
    name: '로얄 쥬빌리 캐로셀',
    spec: '황금 돔 캐노피 · 64필 회전 백마',
    desc: '유럽 왕실 마차를 모티프로 꾸민 고전적인 회전목마로, 황금빛 캐노피 전구와 감미로운 오르골 선율이 어우러집니다.',
    actions: [
      { label: '가까이 보기', icon: 'view', orbit: [-352, 5.5, 30.5, 44, 2.55, 0.22], primary: true }
    ]
  },
  rollingxtrain: {
    category: '아메리칸 어드벤처 · 스틸 코스터',
    name: '롤링엑스트레인',
    spec: '360° 연속 더블 루프 · 코크스크류',
    desc: '붉은 강철 트랙 위를 질주하며 2회 연속 360도 수직 루프와 나선형 코크스크류 회전을 선보이는 클래식 코스터입니다.',
    actions: [
      { label: '가까이 보기', icon: 'coaster', orbit: [-202, 12, -138, 92, 0.35, 0.28], primary: true }
    ]
  },

  // Wildlife across Zootopia / Lost Valley / Panda World
  panda: {
    category: '판다월드 · 자이언트 판다',
    name: '자이언트 판다',
    spec: '하루 대나무 15~20kg 섭취 · 바오 가족',
    desc: '시원한 얼음 바위와 푸른 대나무 숲에서 죽순과 댓잎을 즐기는 바오 가족으로, 판다월드 실내외 방사장에서 만날 수 있습니다.',
    actions: [
      { label: '입구 시점', icon: 'pin', view: 9 },
      { label: '탐방 입장', icon: 'panda', visit: ['panda', 1], primary: true }
    ]
  },
  redPanda: {
    category: '판다월드 · 레서판다 숲',
    name: '레서판다',
    spec: '줄무늬 복슬 꼬리 · 나무 위 생활',
    desc: '적갈색 털과 하얀 얼굴 무늬, 도톰한 줄무늬 꼬리로 균형을 잡으며 나무다리와 대나무 숲을 가볍게 오갑니다.',
    actions: [
      { label: '입구 시점', icon: 'pin', view: 9 },
      { label: '탐방 입장', icon: 'panda', visit: ['panda', 3], primary: true }
    ]
  },
  giraffe: {
    category: '로스트밸리 · 사바나 초식동물',
    name: '기린',
    spec: '키 최대 5.5m · 그물무늬 코트',
    desc: '세계에서 가장 키가 큰 육상 동물로, 긴 목과 혀로 아카시아 나무 꼭대기 잎을 뜯어 먹으며 초원을 유유히 거닙니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 3], primary: true }
    ]
  },
  elephant: {
    category: '로스트밸리 · 오아시스 초식동물',
    name: '코끼리',
    spec: '몸무게 4~6t · 섬세한 코 근육',
    desc: '커다란 부채 모양 귀로 체온을 조절하고 유연한 코로 물과 풀을 집어 올리는 로스트밸리 오아시스의 지혜로운 거인입니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 2], primary: true }
    ]
  },
  lion: {
    category: '사파리월드 · 로스트밸리',
    name: '사자',
    spec: '프라이드 무리 생활 · 바위 전망대',
    desc: '풍성한 갈기를 지닌 수사자와 암사자들이 햇살 비치는 바위 언덕 위에서 넓은 사바나 초원을 굽어보며 휴식합니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 4], primary: true }
    ]
  },
  tiger: {
    category: '사파리월드 · 오아시스 바위',
    name: '백호',
    spec: '푸른 눈동자 · 은백색 줄무늬',
    desc: '순백색 털 위에 선명한 흑갈색 줄무늬와 푸른 눈동자를 지닌 호랑이로, 물가와 바위 협곡 그늘에서 위엄 있게 머뭅니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 2], primary: true }
    ]
  },
  zebra: {
    category: '로스트밸리 · 사바나 초원',
    name: '얼룩말',
    spec: '개체별 고유 줄무늬 · 초원 군집',
    desc: '사람의 지문처럼 저마다 다른 흑백 줄무늬를 지녔으며 기린·코뿔소와 함께 넓은 사바나 초원을 무리 지어 달립니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 3], primary: true }
    ]
  },
  rhino: {
    category: '로스트밸리 · 사바나 초식동물',
    name: '흰코뿔소',
    spec: '단단한 두 개의 뿔 · 초원 방목',
    desc: '넓고 네모난 입술로 낮은 풀을 뜯어 먹는 온순한 대형 초식동물로, 진흙 목욕으로 햇볕으로부터 피부를 보호합니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 4], primary: true }
    ]
  },
  flamingo: {
    category: '로스트밸리 · 협곡 수변 조류',
    name: '홍학',
    spec: '산호빛 깃털 · 협곡 물가 군집',
    desc: '수륙양용 탐험선이 도하하는 바위 협곡 얕은 물가에 무리 지어 서서 우아한 S자 목선과 분홍빛 깃털을 뽐냅니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 1], primary: true }
    ]
  },

  // Key Landmarks
  magictree: {
    category: '글로벌페어 · 상징 랜드마크',
    name: '매직트리',
    spec: '높이 13m · 사계절 테마 등불',
    desc: '글로벌페어 원형 광장 중앙에서 관람객을 맞이하는 환상의 나무로, 계절마다 잎빛과 꽃바구니·야간 등불이 다채롭게 바뀝니다.',
    actions: [
      { label: '시점 이동', icon: 'trees', view: 6, primary: true },
      { label: '가든 산책', icon: 'walk', tour: 'walk' }
    ]
  },
  fourseasons: {
    category: '유러피언 어드벤처 · 대정원',
    name: '포시즌스 가든',
    spec: '음악 분수 · 사계절 화단 · 야간 불꽃쇼',
    desc: '유럽식 기하학 화단과 음악 분수, 신전 무대가 어우러진 중심 정원으로 낮에는 꽃 축제가, 밤에는 퍼레이드와 불꽃쇼가 펼쳐집니다.',
    actions: [
      { label: '정원 시점', icon: 'flower', view: 1, primary: true },
      { label: '불꽃 야경', icon: 'spark', view: 10 }
    ]
  },
  windmill: {
    category: '유러피언 어드벤처 · 홀란드 빌리지',
    name: '네덜란드 풍차',
    spec: '회전 목조 날개 · 계단식 박공 거리',
    desc: '포시즌스 가든 서쪽 화단 너머 자리한 붉은 벽돌 풍차와 네덜란드식 박공 상점가로, 계절 꽃밭과 어우러진 대표 포토 스폿입니다.',
    actions: [
      { label: '가까이 보기', icon: 'castle', view: 7, primary: true }
    ]
  },
  rosegarden: {
    category: '유러피언 어드벤처 · 로즈 캐슬',
    name: '장미원',
    spec: '장미 덩굴 아치 · 로즈 캐슬 가제보',
    desc: '화사한 장미 덩굴 아치 산책로와 돔형 로즈 캐슬이 이어지는 정원으로, 초여름 만개한 장미와 황혼빛 조명이 로맨틱합니다.',
    actions: [
      { label: '산책길 보기', icon: 'flower', view: 8, primary: true }
    ]
  },
  pandaworld: {
    category: '주토피아 · 생태 서식관',
    name: '판다월드',
    spec: '대나무 아트리움 · 4개 관람 구역',
    desc: '자이언트 판다 바오 가족과 레서판다가 살아가는 친환경 대나무 생태관으로, 내부 관람 구역에 직접 들어가 둘러볼 수 있습니다.',
    actions: [
      { label: '입구 시점', icon: 'pin', view: 9 },
      { label: '탐방 입장', icon: 'panda', visit: ['panda', 0], primary: true }
    ]
  },
  lostvalley: {
    category: '주토피아 · 수륙양용 사파리',
    name: '로스트밸리',
    spec: '수륙양용 탐험선 · 5개 사파리 구역',
    desc: '바위 협곡 물길과 사바나 초원을 수륙양용 차량으로 넘나들며 기린·코끼리·백호·사자·홍학과 눈높이에서 교감하는 생태 사파리입니다.',
    actions: [
      { label: '사파리 시점', icon: 'view', view: 4 },
      { label: '탐방 입장', icon: 'safari', visit: ['safari', 0], primary: true }
    ]
  }
}
