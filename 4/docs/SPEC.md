### 목적

Next.js + TypeScript 기반 프론트엔드에서 RainbowKit로 지갑 연결, TypeChain 타입으로 MiniAMM/MockERC20 상호작용, AMM 스왑/유동성/민팅/승인 기능 및 잔액/리저브 표시를 완성한다. 모든 컨트랙트 상호작용은 `types/ethers-contracts`의 타입을 사용한다.

---

### 범위

- 지갑 연결/해제
- MockERC20 민팅
- MiniAMM 사용을 위한 두 토큰 모두 approve
- 스왑 (상수곱 공식 미리보기 및 실행)
- 유동성 추가/제거
- 잔액/리저브 표시 및 트랜잭션 진행 상태 UI

---

### 기술 스택

- React + TypeScript + Next.js (App Router)
- Ethers v6
- wagmi v2 + RainbowKit
- TypeChain (이미 생성된 타입 사용: `types/ethers-contracts`)
- Netlify 배포

---

### 환경 변수

필수 값은 빌드/런타임에서 읽어 사용한다.

- `NEXT_PUBLIC_CHAIN_ID`
- `NEXT_PUBLIC_RPC_URL`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`
- `NEXT_PUBLIC_TOKEN0_ADDRESS` (MockERC20)
- `NEXT_PUBLIC_TOKEN1_ADDRESS` (MockERC20)
- `NEXT_PUBLIC_MINI_AMM_ADDRESS`

---

### 컨트랙트 타입/ABI 사용 원칙

- 컨트랙트 인스턴스 생성 시 반드시 TypeChain 생성 타입을 사용한다.
  - `types/ethers-contracts/MiniAMM`
  - `types/ethers-contracts/MockERC20`
  - 팩토리 사용: `types/ethers-contracts/factories/*__factory`
- ABI는 `4/abi/*.json`가 존재하나, 직접 파싱 대신 팩토리/타입으로 생성한다.

---

### 기능 명세

1) 지갑 연결/해제
   - RainbowKit Provider와 wagmi Config 구성
   - 기본 커넥터(WalletConnect, Injected) 설정
   - 헤더 영역에 ConnectButton 배치

2) 잔액/리저브 표시
   - 연결된 지갑의 `TOKEN0`, `TOKEN1` 잔액 표시
   - MiniAMM의 리저브 표시 (reserve0, reserve1)
   - 새 트랜잭션 확정 후 해당 값들 리프레시

3) 토큰 민팅 (MockERC20)
   - 입력한 수량 민팅 버튼 제공
   - 트랜잭션 전송 → 확인 대기 → 완료 후 잔액 갱신

4) 승인 (approve)
   - 두 토큰 각각에 대해 MiniAMM 주소로 충분한 allowance 설정
   - allowance 미충분 시 경고/버튼으로 승인 유도

5) 스왑
   - 판매 토큰 선택 (TOKEN0 또는 TOKEN1)
   - 판매 수량 입력 시 상수곱 공식으로 예상 수령량 표시
     - `out = (amountIn * reserveOut) / (reserveIn + amountIn)` (수수료가 있다면 포함)
   - 실행 버튼으로 `MiniAMM.swap` 호출
   - 전송 중 버튼 비활성화, 로딩 표시, 확인 후 수치 갱신

6) 유동성 추가/제거
   - 추가: 두 토큰 수량 입력, `addLiquidity` 호출 전 승인 확인
   - 제거: 비율/수량 입력, `removeLiquidity` 호출
   - 확인 후 리저브/잔액 갱신

---

### UI/UX 요구사항

- 버튼은 전송 중 비활성화, 로딩 인디케이터 표시
- 오류 발생 시 토스트/알림 표시(간단 메시지)
- 폼 입력에 대한 기본 검증(양수, 소수점 처리)
- 값 업데이트는 트랜잭션 컨펌 후 즉시 반영

---

### 상태/데이터 흐름

- wagmi hooks로 signer, account, network 상태 확보
- 컨트랙트 리더 함수: 잔액/리저브 조회
- 컨트랙트 라이터 함수: mint/approve/swap/add/remove
- 전역: 프로바이더/체인 설정, 각 페이지/섹션에서 훅으로 사용

---

### 보안/안정성

- 입력값 검증 철저 (음수/NaN 방지, BigInt 변환 시 주의)
- 잘못된 체인 연결 시 경고 및 네트워크 전환 유도
- 실패 트랜잭션 오류 메시지 노출

---

### 완료 기준 (체크리스트)

- [x] 지갑 연결/해제 동작 및 기본 네트워크 설정
- [x] TOKEN0/TOKEN1 잔액 및 MiniAMM 리저브 표시
- [x] MockERC20 민팅 가능 및 잔액 반영
- [x] 두 토큰 approve 처리 및 allowance 확인
- [x] 스왑 인터페이스 미리보기/실행/로딩/갱신
- [x] 유동성 추가/제거 동작 및 갱신
- [x] 오류/로딩 UX 동작


