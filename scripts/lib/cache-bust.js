import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** 오늘 시각 기준 새 캐시버스팅 버전 문자열 생성 (YYYYMMDD_HHmm) */
export function newCacheVersion() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}`;
  return `${date}_${time}`;
}

/**
 * 업로드 대상 CSS/JS 파일을 참조하는 HTML(매니페스트 전체 대상)의 `?time=` 값을 자동 갱신한다.
 *
 * 경로 기준으로(이름만 같은 다른 폴더 파일은 제외) `<link>`/`<script>`의 `?time=...`를 새 버전으로 치환 —
 * 사람이 손으로 안 바꿔도 되게, 업로드 파이프라인 안에서 자동 실행된다.
 *
 * 스캔 대상은 매니페스트 전체 HTML이다(allManifestFiles) — CSS/JS만 고치고 그걸 참조하는
 * HTML은 안 건드린 경우에도 참조가 실제로 다 갱신되도록 하기 위함(예: common.css만
 * 고쳐도 그걸 부르는 header.html/footer.html의 ?time=이 같이 갱신돼야 함).
 * allManifestFiles는 no-upload.txt로 걸러진 목록(loadDeployManifest 결과)이라 다른 사람이
 * 작업 중인 잠긴 파일은 여기 안 들어있으므로 자동으로 제외된다.
 *
 * 리턴: { touched: 실제로 갱신된 HTML 상대경로 목록, version: 새로 부여한 버전 문자열 }
 */
export function bumpCacheBusting(localRoot, allManifestFiles, changedRelPaths) {
  const assetSet = new Set(changedRelPaths.filter((f) => f.endsWith('.css') || f.endsWith('.js')));
  if (assetSet.size === 0) {
    return { touched: [], version: null };
  }

  const version = newCacheVersion();
  const htmlFiles = allManifestFiles.filter((f) => f.endsWith('.html'));
  // 바뀐 파일과 이름이 같은 파일만 비교 후보로 — 매니페스트가 수천 개여도 빠르게
  const assetNames = new Set([...assetSet].map((f) => f.split('/').pop()));
  const candidates = [...new Set([...assetSet, ...allManifestFiles])]
    .filter((f) => assetNames.has(f.split('/').pop()));
  const touched = [];

  for (const rel of htmlFiles) {
    const abs = join(localRoot, rel);
    let content;
    try {
      content = readFileSync(abs, 'utf8');
    } catch {
      continue;
    }

    const next = replaceVersions(content, assetSet, candidates, version);
    if (next !== content) {
      writeFileSync(abs, next, 'utf8');
      touched.push(rel);
    }
  }

  return { touched, version };
}

/**
 * 경로를 비교용 조각으로 분리
 *
 * PHP 출력 구문(<?=$gr_id?>)은 어떤 폴더명이든 될 수 있어 * 로 바꾼다.
 */
function toSegments(path) {
  return path
    .replace(/<\?.*?\?>/g, '*')
    .replace(/^.*\?>/, '*') // PHP 구문 안의 따옴표 때문에 앞이 잘린 경우
    .split('/')
    .filter((s) => s && s !== '.' && s !== '..');
}

/**
 * HTML 참조 경로와 파일 경로가 뒤에서부터 몇 조각 일치하는지 계산
 *
 * 웹 루트와 remoteRoot 깊이가 다를 수 있어 짧은 쪽 길이만큼만 비교한다. 다른 파일이면 0.
 */
function matchDepth(ref, fileRel) {
  const a = toSegments(ref).reverse();
  const b = toSegments(fileRel).reverse();
  if (a.length === 0 || a[0] !== b[0]) {
    return 0;
  }
  const length = Math.min(a.length, b.length);
  for (let i = 1; i < length; i += 1) {
    if (!a[i].includes('*') && a[i] !== b[i]) {
      return 0;
    }
  }
  return length;
}

/**
 * 업로드 대상 파일을 가리키는 ?time= 값만 새 버전으로 치환
 *
 * css/common.css 와 mod/css/common.css 처럼 경로 끝이 겹치면, 매니페스트 파일 중
 * 가장 길게 일치하는 쪽을 참조 대상으로 본다.
 */
function replaceVersions(content, assetSet, candidates, version) {
  return content.replace(/([^"'()\r\n]*)\?time=[^"'\s]*/g, (whole, ref) => {
    let best = 0;
    let matched = false;
    for (const fileRel of candidates) {
      const depth = matchDepth(ref, fileRel);
      if (depth > best) {
        best = depth;
        matched = assetSet.has(fileRel);
      } else if (depth > 0 && depth === best && assetSet.has(fileRel)) {
        matched = true;
      }
    }
    return matched ? `${ref}?time=${version}` : whole;
  });
}
