// Portfolio demos: stand-alone sites made for fictional clients, each at /portfolio/<slug>/.
// Used by /portfolio/ (the gallery) and by /showcase/ (one tower each on the outer ring).
// Thumbnails are screenshots of the demos themselves, saved in public/portfolio/thumbs/<slug>.jpg.

export interface Demo {
  slug: string;
  title: string; // short Korean name shown on the card
  kind: string; // the kind of job a client would commission
  summary: string; // one Korean sentence
  tech: string[];
}

export const DEMOS: Demo[] = [
  { slug: 'pension', title: '윤슬마루 펜션', kind: '숙박 홈페이지', summary: '바닷가 펜션 홈페이지. 달력에서 날짜를 고르면 평일·주말·성수기 요금으로 숙박비가 바로 계산된다.', tech: ['SVG 일러스트', '예약 달력', '반응형'] },
  { slug: 'wedding', title: '하준 ♥ 지아', kind: '모바일 청첩장', summary: '휴대폰에서 여는 청첩장. 사진첩, 디데이, 오시는 길, 계좌 복사, 참석 여부, 방명록까지 갖췄다.', tech: ['모바일 우선', '방명록', '공유'] },
  { slug: 'memorial', title: '故 임채화 선생님', kind: '온라인 추모관', summary: '평생 아이들을 가르친 분을 기리는 추모관. 생애 연표, 추억 그림, 촛불과 헌화, 추모 글을 남길 수 있다.', tech: ['연표', '헌화·촛불', '방명록'] },
  { slug: 'birthday', title: '윤봄의 서른 번째 생일', kind: '생일 축하 페이지', summary: '친구들이 만든 생일 페이지. 촛불을 눌러 끄거나 마이크에 불면 꺼지고, 다 끄면 색종이가 터진다.', tech: ['SVG 케이크', '마이크 입력', '색종이 효과'] },
  { slug: 'product-3d', title: 'MORAE 듄 원', kind: '3D 제품 페이지', summary: '휴대용 스피커를 3D로 돌려 보며 색과 마감을 고르는 제품 페이지. 분해도와 기능 설명 지점이 있다.', tech: ['three.js', '실시간 재질', '분해도'] },
  { slug: 'floor-plan', title: '하람 리버하임 84A', kind: '사이버 모델하우스', summary: '아파트 평면도를 2D로 보고, 같은 데이터로 만든 3D 모형 안을 1인칭으로 걸어 다닌다.', tech: ['SVG 평면도', '3D 모형', '1인칭 둘러보기'] },
  { slug: 'game-2d', title: '반딧불 목동', kind: '2D 게임', summary: '등불로 반딧불을 모아 유리병까지 데려가는 아케이드 게임. 키보드와 터치 모두 된다.', tech: ['Canvas', '합성 효과음', '터치 조작'] },
  { slug: 'game-3d', title: '바람 팽이', kind: '3D 게임', summary: '하늘섬 위에서 팽이를 굴려 씨앗을 모으는 3D 게임. 다섯 판과 끝없는 모드가 있다.', tech: ['three.js', '직접 만든 물리', '그림자'] },
  { slug: 'matching', title: '결', kind: '매칭 앱', summary: '취향과 생활 리듬으로 궁합을 계산하는 데이팅 앱 시제품. 점수가 왜 그렇게 나왔는지 보여 준다.', tech: ['스와이프 제스처', '궁합 계산', '안전 기능'] },
  { slug: 'daylight', title: '해는 언제 뜨고 질까', kind: '데이터 인사이트 사이트', summary: '한국 12곳의 일출·일몰과 낮 길이를 천문 계산식으로 구해 지도와 그래프로 살펴본다.', tech: ['천문 계산', 'SVG 차트', '자동 해설'] },
  { slug: 'music', title: '밤의 회로', kind: '라이브 코딩 음악', summary: '패턴을 코드로 써서 앰비언트·전자음악을 실시간으로 트는 브라우저 악기. 모든 소리를 직접 합성하고 두 덱을 크로스페이더로 섞는다.', tech: ['Web Audio 합성', '패턴 언어', '녹음'] },
  { slug: 'quiz', title: '나를 닮은 반려식물 테스트', kind: '마케팅 심리테스트', summary: '12문항으로 나와 닮은 식물을 찾는 브랜드용 심리테스트. 결과를 인스타그램용 카드 이미지로 저장하고 링크로 공유한다.', tech: ['결과 카드 이미지', '공유 링크', '점수 설계'] },
  { slug: 'table-order', title: '달무리 커피 테이블 주문', kind: 'QR 주문 웹앱', summary: 'QR을 찍으면 열리는 테이블 주문 화면과 사장님 주방 화면. 다른 탭에 열어 두면 주문과 상태가 실시간으로 오간다.', tech: ['옵션별 가격', '주방 화면 연동', '더치페이 계산'] },
  { slug: 'generative-art', title: 'Seed Studio', kind: '생성 예술 포스터', summary: '시드 하나로 포스터 한 장을 그리는 생성 예술 공방. 여섯 가지 알고리즘으로 그리고, A3 300dpi 인쇄용 파일과 SVG로 내보낸다.', tech: ['생성 알고리즘', '인쇄용 내보내기', '링크로 재현'] },
  { slug: 'scrolly', title: '8분 19초', kind: '스크롤리텔링', summary: '태양 속에서 출발한 햇빛이 우리 눈에 닿기까지를 스크롤로 따라가는 이야기. 지구를 끌어 날짜별 빛의 도착 시간을 직접 계산해 본다.', tech: ['스크롤 연동 그래픽', '케플러 방정식', '출처 표기'] },
];
