# Eodiga 어디가 🇰🇷

**Eodiga(어디가)** — 한국을 여행하는 외국인과 **검증된 한국 대학생 로컬 친구**를 이어주는 앱 (Expo / React Native MVP).

> 전문 가이드가 아니라, 현지인이 실제로 가는 곳을 보여주는 "친구".

## 핵심 설계: 거래 우회 문제 해결

| 장치 | 구현 |
|---|---|
| 건당 수수료 ❌ → **여행 단위 패스** | Day $45 / 3-Day $119 / 7-Day $229. 같은 버디를 또 만나도 추가비용 없음 → 우회할 이유 제거 |
| 앱 안에서만 얻는 가치 (여행자) | 학교 인증 배지, 노쇼 환불, 안전 체크인 |
| 앱 안에서만 얻는 가치 (가이드) | 수수료 0%, 만남당 50,000원, 활동 증명서 |
| 연락처 필터 | 패스 없으면 채팅에서 전화번호·이메일·카톡/인스타 ID 차단. **패스 생기면 해제** (친구로 남는 게 목표) |

## XYZ 가설 검증 (펀널 이벤트)

| 가설 | 이벤트 |
|---|---|
| xyz1 이메일 제출해 프로필 확인 | `view_guide` → `email_submit` (프로필 상세는 이메일 입력 후 공개) |
| xyz2 가입/관심 | `message_sent`, `checkout_view` |
| xyz3 결제 버튼 클릭 | `pay_click` — **가짜 문(fake door)**: 실제 결제 없이 예약 의사만 기록 |
| 가이드 공급 가설 | `guide_apply` |

Supabase 사용 시 `select * from funnel;` 로 단계별 전환 수 확인.

## 화면
- **시작 화면** (`/welcome`) – “여행자 / 가이드” 선택 + 언어 선택. 선택은 기기에 저장되고, 각 모드 안에서 언제든 전환 가능
- **Explore** – 관심사 필터(나이트라이프·로컬 음식·역사…)로 버디 둘러보기
- **Guide 상세** – 이메일 입력 후 자기소개·추천 장소 공개, 메시지/패스
- **Chat** – 연락처 필터링 채팅 (Supabase realtime)
- **Checkout** – 패스 선택 & 예약 (무과금)
- **가이드 모드** (`/host`, 한국어) – 학교 이메일 코드 로그인 → 받은 메시지함(실시간, “답장 필요” 표시) → 답장. 여행자가 패스 구매 전이면 가이드 쪽 연락처도 차단
- **Apply** – 대학생 가이드 지원 (한국어). `.ac.kr`/`.edu` 학교 메일로 온 **8자리 코드** 입력 → 인증된 이메일만 지원서 저장 가능 (RLS + `school_email_confirmed`)

## 실행

```bash
npm install
npx expo start        # 폰에서 Expo Go로 QR 스캔, 또는 w 로 웹
```

환경변수가 없으면 **데모 모드**(샘플 가이드 4명, 메모리 상태, 가이드 자동응답, 학교메일 인증 생략).

### Supabase 연결
전용 Supabase 프로젝트 **`eodiga`** (서울 리전, `qhikfwksuqvxtuprounv`).

1. 테이블: `supabase/migrations/20261202000000_eodiga_init.sql` (이미 적용됨)
2. 대시보드 설정 (SQL로 불가):
   - ✅ **Authentication → Sign In / Providers → Allow anonymous sign-ins** 켜짐
   - ✅ 커스텀 SMTP (Gmail `eodiga.app@gmail.com`)
   - ✅ **Emails → Confirm sign up / Magic link** 템플릿: `{{ .Token }}` 코드 메일 (코드 길이 8자리)
   - ✅ **URL Configuration → Site URL** = `https://eodiga-blue.vercel.app` (메일 링크를 쓰게 될 경우의 도착 페이지)
3. `.env.example` → `.env` 복사 후 URL / publishable key 입력
4. 가이드 승인 (SQL Editor):
   ```sql
   select id, name, school_email, university, bio, created_at from guide_applications where status = 'pending';
   select approve_guide_application(<id>);   -- guides 에 프로필 생성 + 승인 처리
   ```
   승인된 가이드는 앱 **My trip → 가이드 로그인**에서 학교 이메일 + 코드로 로그인해 받은 메시지에 답장
5. 펀널 확인: SQL Editor에서 `select * from funnel;`

> ⚠️ `guides`의 샘플 가이드 4명(Minji·Junho·Seoyeon·Dohun)은 테스트용입니다. 실제 광고/사용자 받기 전에 꺼 주세요:
> `update guides set active = false where name in ('Minji','Junho','Seoyeon','Dohun');`

## 언어 (i18n)
- 모든 화면 문구는 `src/lib/i18n.ts` 한 곳에 영어(`en`)·한국어(`ko`)로 있어요. 가이드가 쓴 내용(자기소개 등)은 번역하지 않아요.
- 개발 중에는 기본 언어가 한국어: `DEFAULT_LOCALE = 'ko'`. **출시 때 `'en'`으로 바꾸면 영어가 기본**이 되고, 사용자는 앱 안(시작 화면 / 내 여행 / 가이드 모드)에서 바꿀 수 있어요.
- 문구를 추가할 땐 `en`에 먼저 넣고 `ko`에도 같은 키를 넣으면 돼요(빠지면 타입 오류로 알려줘요).

## 다음 단계
- 가이드 프로필 편집 (관심사·추천 장소·나이), 푸시 알림(새 메시지)
- 실제 결제 (Stripe / 토스페이먼츠) — 가짜 문 데이터로 가격 검증 후
- 위치 공유·SOS, 후기/평점, 푸시 알림
- `eas build` 로 TestFlight / 내부 테스트 배포

## 구조
```
src/app/            Expo Router 화면 (탭: index·chats·me / guide/[id] / chat/[id] / checkout / apply)
src/lib/store.tsx   상태 + Supabase 연동 + 펀널 트래킹
src/lib/contactFilter.ts  연락처 감지
src/lib/seed.ts     샘플 가이드 & 패스 요금
supabase/migrations/  테이블 + RLS + funnel 뷰 + 학교메일 인증 확인
landing/index.html  이메일 링크 도착 페이지 (Vercel: eodiga-blue.vercel.app, 현재는 코드 방식이라 예비용)
```
