# sftp-deploy-kit

SFTP/FTP 서버와 로컬 폴더를 안전하게 맞추는 CLI 키트.

- 바뀐 파일만 골라 업로드
- 업로드 전 서버 변경 확인 · 자동 백업 · 롤백
- CSS/JS 캐시버스팅 자동 갱신
- 업로드 안 된 변경의 커밋 차단

**목차**

| 처음이라면 | 쓰는 중이라면 | 상황별 |
|---|---|---|
| [🚀 빠른 시작](#quick-start) | [📅 평소 작업](#daily) | [📂 루트 모드](#root-mode) |
| [🐳 로컬 PHP (Docker)](#docker) | [💻 명령어](#commands) | [🧹 캐시버스팅](#cache) |
| [🔧 설정](#config) | [🔒 안전장치](#safety) | [🤖 AI 코딩 툴](#ai-tools) |
| | [🔄 업데이트](#update) | |

<br>

<a id="quick-start"></a>

## 🚀 빠른 시작

처음 한 번만 위에서부터 순서대로 따라 하세요. 직접 하는 일은 **폴더 만들기와 설정 파일 2개 채우기**뿐입니다.

| 폴더 · 파일 | 만드는 방법 | 단계 |
|---|---|---|
| `my-site/` | **직접** 생성 | 1 |
| `package.json` · `node_modules/` | `npm` 명령 | 2 |
| `.vscode/sftp.json` | `init`이 생성 → **직접 채움** | 3 · 4 |
| `deploy/<이름>.deploy.json` | `init`이 생성 → **직접 채움** | 3 · 5 |
| `html/` | `pull`이 생성 | 6 |

---

### STEP 1. 폴더 만들기

```bash
mkdir my-site && cd my-site && git init
# 저장소가 이미 있으면: git clone <주소> my-site && cd my-site
```

- 이후 명령은 전부 이 폴더 안에서 실행합니다.
- VS Code도 이 폴더를 열어야 SFTP 확장이 설정을 찾습니다.
- `html/` 폴더는 만들지 마세요. STEP 6에서 자동으로 생깁니다.
- 저장소 루트가 곧 웹 루트라면 [루트 모드](#root-mode)를 먼저 보세요.

---

### STEP 2. 키트 설치

```bash
npm init -y        # package.json 이 없을 때만
npm install -D github:yanoo-dev/sftp-deploy-kit
```

---

### STEP 3. `.vscode/sftp.json` · `deploy` 설정 파일 만들기

아래 명령이 `.vscode` 폴더와 설정 파일을 **자동으로 만듭니다.** 직접 만들 필요 없습니다.

```bash
npx sftp-kit init
```

질문 두 개가 나옵니다. 그냥 Enter를 누르면 기본값이 들어갑니다.

| 질문 | 기본값 | 입력할 값 |
|---|---|---|
| 로컬 소스 폴더명 | `html` | 서버 파일을 받을 폴더 이름 |
| 배포 매니페스트 이름 | `main` | 업로드 묶음 이름 (예: `my-site`) |

정상이면 이렇게 나옵니다.

```
[init] 생성: .vscode/sftp.json (context: "html")
[init] 생성: deploy/main.deploy.json
[init] 생성: deploy/no-upload.txt
[init] 생성: .env (폴백용 — …)
[init] 생성: backups/.gitkeep
[init] package.json scripts 등록: init, pull, upload:changed, …
[init] .gitignore 추가: …
[init] .gitattributes 추가: …
[init] 완료. 다음 순서: …
```

만들어졌는지 확인합니다. `.vscode`는 숨김 폴더라 `ls`만 치면 안 보입니다.

```bash
ls -a .vscode deploy
```

```
.vscode:
.  ..  sftp.json                          ← STEP 4에서 채울 파일

deploy:
.  ..  main.deploy.json  no-upload.txt    ← main.deploy.json 은 STEP 5에서 채움
```

> [!TIP]
> **안 될 때**
>
> - `Missing script: "init"` → 처음 한 번은 `npm run`이 아니라 `npx sftp-kit init`
> - `이미 있음, 건너뜀` → 기존 파일이 있는 것. 그 파일을 그대로 채우면 됩니다
> - 파일이 안 보임 → `.vscode`는 숨김 폴더. `ls -a`로 확인 (Finder는 `⌘ ⇧ .`)
> - 질문이 안 나옴 → `npx sftp-kit init --context=html --manifest=main`

---

### STEP 4. `.vscode/sftp.json` 접속 정보 입력

파일을 열어 서버 담당자에게 받은 값을 채웁니다.

```bash
code .vscode/sftp.json      # VS Code 로 열기
```

📄 **`.vscode/sftp.json`**

```json
{
  "protocol": "sftp",
  "host": "서버주소",
  "port": 22,
  "username": "계정",
  "password": "비밀번호",
  "remotePath": "/var/www/html",
  "pullRemoteRoot": "/var/www/html",
  "context": "html",
  "pullExclude": "logs,tmp,sessions",
  "skipGitTrack": true
}
```

> [!IMPORTANT]
> `remotePath`와 `pullRemoteRoot`는 **같은 경로**로 적습니다.

> [!TIP]
> FTP 서버면 `"protocol": "ftp"`, `"port": 21`로 바꿉니다.

---

### STEP 5. `deploy/<이름>.deploy.json` 업로드 범위 입력

파일을 열어 내가 작업하는 폴더만 적습니다.

📄 **`deploy/<이름>.deploy.json`**

```json
{
  "remoteRoot": "/var/www/html",
  "directories": ["pages/my-site", "assets"],
  "files": ["_modules/site/views/layer_popup.html"]
}
```

> [!IMPORTANT]
> `remoteRoot`는 STEP 4의 `remotePath`와 **같은 경로**로 적습니다. 두 값이 다르면 `remoteRoot`가 우선합니다.

- `directories`는 하위 폴더까지 포함합니다. `assets/*` 같은 와일드카드는 쓸 수 없습니다.
- `files`는 파일 하나만 올릴 때 씁니다. 없으면 `[]`로 둡니다.
- 폴더 구조를 모르면 STEP 6을 먼저 하고 돌아와서 채워도 됩니다.

---

### STEP 6. 서버 파일 받기

```bash
npm run pull
npm run deploy:check -- --page=<이름>   # STEP 5에 적은 경로 확인
```

---

### STEP 7. 첫 커밋

> [!WARNING]
> **커밋 전에 비밀번호가 든 폴더를 제외하세요.** 이미 push했다면 **비밀번호부터 교체**한 뒤 저장소에서 제거하세요.

```bash
grep -rl "password" html/__uok__/config html/application/config 2>/dev/null
echo "html/__uok__/" >> .gitignore

git add -A && git commit -m "backup: 초기 pull"
```

서버의 `.gitignore`가 작업 폴더를 제외하면 `upload:changed`가 변경을 찾지 못합니다. 한 번 강제로 추적하세요.

```bash
git ls-files html/assets | wc -l   # 0 이면 제외된 상태
git add -f html/assets html/pages/my-site
git commit -m "track: 작업 폴더 추적"
```

---

### STEP 8. 원격 저장소 연결

로컬에서만 쓰면 건너뜁니다.

```bash
git remote add origin <저장소 주소>
git ls-remote origin                                # 이미 올라간 커밋이 있는지 확인
git push -u origin "$(git branch --show-current)"   # 아무것도 안 나왔을 때만
```

> [!WARNING]
> 목록이 나오면 바로 push하지 말고 `git fetch origin`으로 기존 커밋부터 확인하세요.

`main` push가 거부되면 `develop` 같은 작업 브랜치로 올립니다.

---

### STEP 9. 훅 설치 · 연결 확인

```bash
npm run hook:install

# 파일 하나를 수정한 뒤
npm run upload:changed             # 목록 확인 → y
git commit -am "test: 연결 확인"
```

---

### ✅ 완성된 모양

```
my-site/                      ← 명령은 항상 여기서 실행
├─ package.json
├─ .vscode/sftp.json          ← 접속 정보 (git 제외)
├─ deploy/<이름>.deploy.json  ← 업로드 범위 (git 제외)
├─ backups/                   ← 업로드 전 자동 백업 (git 제외)
└─ html/                      ← 실제 작업 폴더 (서버와 같은 구조)
```

<br>

<a id="update"></a>

## 🔄 업데이트

```bash
npm update sftp-deploy-kit
```

> [!NOTE]
> npm 레지스트리에는 없습니다. 설치할 때는 반드시 `github:` 주소를 쓰세요.

<br>

<a id="daily"></a>

## 📅 평소 작업

```bash
npm run pull             # 서버가 바뀌었을 수 있을 때
npm run upload:changed   # 수정 후 업로드 (목록 확인 → y)
git commit               # 업로드 후 커밋
```

> [!IMPORTANT]
> **업로드 → 커밋 순서를 지키세요.** 먼저 커밋한 파일은 `upload:changed` 목록에서 빠집니다.

- 미커밋 파일이 모두 대상입니다. 남의 작업이 섞이지 않았는지 목록을 확인하세요.
- `upload:changed`는 git 저장소에서만 동작합니다. git이 없으면 파일을 지정하세요.

```bash
npm run upload -- <이름> --only="css/layout.css,js/main.js"
```

- 터미널 입력이 안 되는 환경(AI 에이전트 등)에서는 `yes | npm run upload:changed`로 실행합니다.

<br>

<a id="commands"></a>

## 💻 명령어

`npm run`에서 옵션을 줄 때는 `--`를 한 번 넣습니다. `npx sftp-kit <명령>`으로 실행하면 `--` 없이 바로 적습니다.

### 받기 · 올리기

| 명령어 | 역할 |
|---|---|
| `npm run pull` | 서버 전체 받기 |
| `npm run pull -- --paths="a.css,sub"` | 지정한 파일 · 폴더만 받기 |
| `npm run upload:changed` | 바뀐 파일만 업로드 |
| `npm run upload -- <이름>` | 매니페스트 전체 업로드 |
| `npm run upload -- <이름> --only="a.css"` | 지정한 파일만 업로드 |

`upload` · `upload:changed`에 `--force`를 붙이면 서버 변경 경고를 통과합니다.

### 점검 · 복원

| 명령어 | 역할 |
|---|---|
| `npm run deploy:check -- --page=<이름>` | 로컬 파일 존재 확인 |
| `npm run deploy:backup -- --page=<이름>` | 서버 변경 확인 + 백업만 |
| `npm run deploy -- --page=<이름>` | 서버 변경 확인 · 백업 없이 업로드만 |
| `npm run deploy:rollback -- --page=<이름> --backup=<id>` | 백업으로 서버 복원 |

### 설정 · 기타

| 명령어 | 역할 |
|---|---|
| `npm run init` | 설정 파일 생성 |
| `npm run hook:install` | 커밋 차단 훅 설치 (`-- --force`: 재설치) |
| `npm run track` | 매니페스트 폴더를 git 추적 대상으로 등록 |
| `npm run sftp:auto off` / `on` / `status` | VS Code `downloadOnOpen` 전환 |
| `npm run remove-git` | 받은 폴더 안의 서버측 `.git` 제거 |
| `npx sftp-kit <명령> --help` | 실행하지 않고 사용법만 출력 |

<br>

<a id="config"></a>

## 🔧 설정

### `.vscode/sftp.json`

VS Code SFTP 확장과 함께 쓰는 파일입니다.

| 키 | 역할 |
|---|---|
| `protocol` / `port` | `sftp`(기본, 22) 또는 `ftp`(21) |
| `remotePath` | 업로드 기준 서버 폴더 |
| `pullRemoteRoot` | 받아올 서버 폴더 (생략하면 `remotePath`) |
| `context` | 로컬 소스 폴더 (`html`, 루트 모드는 `.`) |
| `pullExclude` | 받지 않을 이름, 콤마로 구분 |
| `skipGitTrack` | `true`면 `.gitignore`를 자동 수정하지 않음 |

- 매니페스트의 `remoteRoot`가 `remotePath`보다 **우선**합니다.
- `--exclude`는 `pullExclude`에 추가되지 않고 **통째로 대체**합니다.

### SSH 키 접속

`password` 대신 아래 키를 넣습니다. 암호가 없으면 `passphrase`는 생략합니다.

```json
{
  "privateKeyPath": "/Users/me/.ssh/id_ed25519",
  "passphrase": "키 암호"
}
```

### 업로드 제외

`deploy/no-upload.txt`에 파일명이나 `*` 패턴을 한 줄에 하나씩 적으면 업로드와 git 추적에서 빠집니다.

<br>

<a id="safety"></a>

## 🔒 안전장치

### 서버 변경 확인

업로드 전에 서버 파일을 `backups/`에 백업하고, 마지막 배포 · pull 내용과 다르면 중단합니다.

1. `backups/<시각>/`의 파일을 로컬과 비교합니다.
2. 남의 변경이 있으면 로컬에 먼저 반영합니다.
3. 실행했던 명령에 `--force`를 붙여 다시 올립니다.

줄바꿈만 다르거나 서버 내용이 git 마지막 커밋과 같으면 통과합니다.

> [!WARNING]
> VS Code 확장으로 직접 올린 파일은 경고가 뜰 수 있습니다. **로컬을 더 고치기 전에** `npm run pull -- --paths="파일경로"`로 맞추세요. 고친 뒤 실행하면 서버 내용으로 덮어써집니다.

### 커밋 차단 훅

업로드하지 않은 변경이 있으면 커밋을 막습니다. 업로드 후 에디터가 파일을 다시 저장한 경우도 잡으니, `--no-verify` 대신 다시 업로드하세요.

### 받기 실패

받지 못한 파일은 건너뛰고 마지막에 목록으로 보여줍니다.

### 경로 불일치 경고

업로드 경로와 `pullRemoteRoot`가 다르면 경고합니다. 특별한 이유가 없으면 같은 경로로 맞추세요.

<br>

<a id="root-mode"></a>

## 📂 루트 모드

저장소 루트가 곧 웹 루트일 때 씁니다. (회사 GitLab 등)

```json
{
  "remotePath": "/data/www/html",
  "pullRemoteRoot": "/data/www/html",
  "context": ".",
  "skipGitTrack": true
}
```

키트 파일은 회사 저장소에 커밋하지 말고, 내 컴퓨터에만 적용되는 `.git/info/exclude`에 등록합니다.

```bash
cat >> .git/info/exclude <<'EOF'
/package.json
/package-lock.json
/node_modules/
/deploy/
/backups/
/.env
/.env.*
/.gitattributes
EOF
```

> [!WARNING]
> `pull`은 저장소 루트를 서버 내용으로 덮어씁니다. **먼저 커밋하세요.**

- `init`은 `.gitignore` · `.gitattributes`를 수정합니다. 실행 후 `git diff`로 확인하고 되돌리세요.
- 업로드 전에 현재 브랜치를 확인하세요.

<br>

<a id="cache"></a>

## 🧹 캐시버스팅

업로드한 CSS/JS를 참조하는 HTML의 `?time=` 값을 갱신하고, 그 HTML도 함께 올립니다.

- HTML에 `파일명.css?time=…`이 그대로 적혀 있어야 동작합니다.
- PHP가 파일명을 조립하면 갱신되지 않습니다. 템플릿에서 `?v=<?=filemtime($path)?>`를 쓰세요.
- 이름이 같아도 폴더가 다르면 갱신하지 않습니다. 단, PHP 변수 폴더와 상대경로는 구분할 수 없어 함께 갱신될 수 있습니다.

<br>

<a id="docker"></a>

## 🐳 로컬 PHP (Docker)

서버와 같은 PHP 버전을 내 컴퓨터에서 돌려 `http://localhost:<포트>/`로 확인합니다.

> [!WARNING]
> **운영 DB에 직접 연결됩니다.** 읽기만 하고, 로컬에서 등록 · 수정 · 삭제하지 마세요.

**준비물**

- Docker Desktop 설치 · 실행
- [빠른 시작](#quick-start)의 STEP 6까지 완료 (키트 설치 · 서버 파일 받기)

---

### DOCKER STEP 1. 코어 폴더 받기

`pullExclude`로 `__uok__` · `__system__`을 뺐다면 먼저 받습니다. 이미 있으면 건너뜁니다.

```bash
npm run pull -- --paths="__uok__,__system__"
```

---

### DOCKER STEP 2. Docker 파일 만들기

DB 접속 방식에 맞는 것 **하나만** 실행합니다.

**A. DB에 직접 접속할 수 있을 때** (공인 IP DB)

```bash
npx sftp-kit docker:init --name=my-site --port=8080 --php=7.2 --db-host=<DB주소>
```

**B. DB가 서버 안에서만 열릴 때** (`user@localhost` 전용 계정)

```bash
npx sftp-kit docker:init --name=my-site --port=8082 --php=7.4 --db-tunnel
npm run db:tunnel        # 다른 터미널에 계속 켜두기
```

> [!TIP]
> `db:tunnel`은 `sftp.json`의 SSH 계정으로 서버에 들어가 DB에 연결합니다. 비밀번호와 개인키 모두 그대로 씁니다.

---

### DOCKER STEP 3. `docker-compose.yaml` 확인

DOCKER STEP 2를 실행하면 프로젝트 루트에 **자동으로 생깁니다.** 직접 만들 필요 없이 값만 확인하세요.

📄 **`docker-compose.yaml`** (A 방식 예시)

```yaml
name: my-site
services:
  web:
    image: my-site-web
    build: ./_docker                  # _docker/Dockerfile 로 이미지 생성
    ports:
      - "8080:80"                     # 앞 숫자가 브라우저 접속 포트
    volumes:
      - ./html:/var/www/html          # 내 작업 폴더 : 컨테이너 웹 루트
    environment:
      - CI_ENV=development
      - DB_PROXY_HOST=<DB주소>
      - DB_PROXY_PORT=3306
```

| 바꾸고 싶은 것 | 고칠 줄 |
|---|---|
| 접속 포트 | `ports`의 앞 숫자 (`"8090:80"`) |
| 작업 폴더 | `volumes`의 앞 경로 (루트 모드는 `.`) |
| DB 주소 · 포트 | `DB_PROXY_HOST` · `DB_PROXY_PORT` |

B 방식(`--db-tunnel`)은 DB 값이 `host.docker.internal` · `13306`으로 들어갑니다. 고친 뒤에는 `docker compose up -d`를 다시 실행하세요.

---

### DOCKER STEP 4. 실행

```bash
docker compose up -d --build     # 첫 빌드는 3~10분
npm run db:status                # "DB 연결 ✅" 확인
```

브라우저에서 `http://localhost:<포트>/`를 엽니다.

---

### DOCKER STEP 5. 저장하면 자동 새로고침

```bash
npm run dev
```

포트는 자동으로 정해집니다. (예: 8082 → 3002)

---

### 평소 켜고 끄기

```bash
npm run docker:up
npm run docker:down
```

### 자동으로 처리되는 것

- **웹 루트** — `sftp.json`의 `context`를 따릅니다. (`html` → `./html`, `.` → 저장소 루트)
- **git 제외** — 루트 모드는 `.git/info/exclude`, 그 외는 `.gitignore`에 등록합니다.
- **스크립트** — `db:status` · `db:fix` · `docker:up` · `docker:down` · `dev`와, 방식에 따라 `db:tunnel` 또는 `db:office` · `db:home`을 등록합니다.
- **browser-sync** — 없으면 설치합니다.

### 옵션

| 옵션 | 역할 |
|---|---|
| `--name` | 컨테이너 이름 (기본: 폴더명, 프로젝트끼리 겹치면 안 됨) |
| `--web-dir` | 웹 루트 (기본: `context`) |
| `--db-port` / `--tunnel-port` | DB 포트(3306) / 터널 포트(13306) |
| `--watch` / `--dev-port` | `dev` 감시 폴더 / 포트 (루트 모드는 `--watch=pages`처럼 좁히기 권장) |
| `--no-dev` | browser-sync 생략 |
| `--mcrypt` / `--no-mcrypt` | mcrypt 포함 여부 (기본: 7.x만 포함) |
| `--force` | 기존 파일 덮어쓰기 |

### 생성 파일

| 파일 | 역할 |
|---|---|
| `docker-compose.yaml` | 포트 · 볼륨 · DB 주소 |
| `_docker/Dockerfile` | PHP · Apache 이미지 (mysqli · gd · mbstring · zip) |
| `_docker/docker-entrypoint-local.sh` | `localhost` DB 접속을 원격 DB로 연결 |
| `_docker/db-proxy.sh` | DB 연결 확인 · 전환 |
| `_docker/htaccess.local` | https · www 리다이렉트를 뺀 사본 (필요할 때만, 원본은 그대로) |

### 안 될 때

- **재택 등 외부에서 DB 접속이 안 될 때 (A 방식)** — `npm run db:home`(로컬 13306 터널 경유), 직접 연결로 돌아올 때 `npm run db:office`
- **Docker Hub 타임아웃** — 같은 Dockerfile로 만든 이미지가 있으면 `docker tag <기존이미지> <name>-web:latest` 후 `docker compose up -d`
- **다른 CMS라서 안 맞을 때** — `_docker/Dockerfile`의 확장 목록을 소스에 맞게 수정
- **이전 구조에서 옮길 때** — 루트의 `Dockerfile` · `docker-entrypoint-local.sh` · `scripts/db-proxy.sh`와 `package.json`의 기존 `db:*` 줄을 지우고 `docker:init --force`

<br>

<a id="ai-tools"></a>

## 🤖 AI 코딩 툴 (선택)

AI 툴이 수정하는 동안 VS Code의 자동 다운로드를 끕니다. Claude Code는 `.claude/settings.json`에 추가하세요.

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command",
      "command": "test -f .vscode/sftp.json && npx sftp-kit sftp:auto off >/dev/null 2>&1 || true" }] }],
    "SessionEnd": [{ "hooks": [{ "type": "command",
      "command": "test -f .vscode/sftp.json && npx sftp-kit sftp:auto on >/dev/null 2>&1 || true" }] }]
  }
}
```

---

## License

[MIT](./LICENSE)
