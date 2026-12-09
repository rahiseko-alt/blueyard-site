# BlueYard Capital 再現度・検証ログ（推測箇所・曖昧箇所の記録）

対象元サイト: `https://blueyard.com/`
抽出ソース: `/_nuxt/DMtH1R3f.js`, `/_nuxt/DNrMv7f2.js`, `/webgl/theatre/blueyard/state.json`, DOM/CSS実測

---

## 1. 元サイトから直接確認・抽出した箇所（Verified）

- **カラー・タイポグラフィ・レイアウト**
  - 背景 `#FFF6F4`、インク `#090B11`、本文 `#090B11CC`、ホバー `#36363C`、ライブバッジ `#F92413`
  - 6セクションのグラデーション（`.gradient-header` / `computing` / `engineering` / `biology` / `crypto` / `team`）および `--section-flag` バッジ色
  - フォント: `Instrument Sans` (400, 500) + `Geist Mono` (300, 500)
  - 32カラム `.site-grid`・ルート流体スケール `clamp(10px, 0.8333333vw, 48px)`（1440px で `1rem = 12px`）
- **UI コンポーネント＆構成**
  - 3D回転キューブプリローダー（`140×140px`, `perspective: 400px`, `rotateCube` 3s, `000%–100%`）
  - クリップパス展開メニュー（`01〜05`＋下部ユーティリティ）、4カラム段違いノッチ付きカード（`EXIT` / `PRIOR WORK`）、左下の `01〜05 / 05` セクションオドメーター、右下の `LIVE` ティッカー、円形回転チームダイヤル（20名・11°刻み）
- **Three.js ヒーロー球体（`landing-orb`）＆背景（`Yle`）の設計**
  - `PerspectiveCamera(45, w/h, 0.1, 500)` + `setFocalLength(50)`
  - 背景: `SphereGeometry(1, 12, 12)` `BackSide` スケール拡大＋3D Simplex ノイズ（`#FF5050` / `#D2AE41` / `#FAF4C9` など各セクション3色）
  - ヒーロー球体3層構造:
    1. コア球体（半径 `3`, 5オクターブ 3D fBm クラウド + 2灯 Phong + Fresnel `#F5E5E2`, `#FFA077`, `#DB1010`, `#E7B56B`, `#B82E51`, `shininess: 74`）
    2. 表面パーティクルシェル（半径 `2.95`, 暖色コーラル〜オレンジ `#DD4C4C`→`#FF9552`, 影 `#2D0527`, 上位2% HDRハイライト）
    3. コロナフレア粒子リング（半径 `2.9` から放射拡大、`AdditiveBlending`, 赤〜シアン `#8AEDF0`）
  - イントロ演出（`{y:-4, z:8, rotX:2} → {0,0,0}`）およびスクロールカメラ追従

---

## 2. 推測・近似・置換した箇所（Approximated / Inferred）

| 項目 | 元サイトの仕様 | 本再現での扱い（差分） |
|---|---|---|
| **フレームワーク** | Nuxt 3 + Vue 3 + Sanity CMS + Theatre.js | Next.js 16 (App Router) + React + TypeScript + Tailwind CSS v4 + Three.js + GSAP ScrollTrigger + Lenis |
| **専用 3D モデル (`.glb`)** | `computing.glb`, `engineering-orb.glb`, `engineering-orb-gaps.glb`, `eye.glb`, `crypto-inner/outer-sphere-points.glb`, `team-cube.glb`, `team-ball.glb` | 独自アセットのため直リンクせず、各セクションの造形・配色に合わせて Three.js プロシージャルジオメトリ（編組バンド球・金属ジオデシック装甲球・虹彩ガラス球・粒子＋軌道線ガラス球・`InstancedMesh` 脈動キューブ球）で近似再現 |
| **専用マットキャップ・環境マップ** | `blurry_silver_mirrorball.jpg`, `chrome-ring.png`, `soft-light-env.webp`, `hex-normal.png`, `normalMapSphere.jpg`, `team-orb-env.jpg` | 独自アセットのため、カスタム GLSL シェーダーおよび Three.js `MeshStandardMaterial` / `MeshPhysicalMaterial` + 2灯ライティングで近似再現 |
| **GPGPU パーティクル数・流体シム** | `65,536` (`256×256`) FBO GPGPU 表面粒子 + `9,216` フレア粒子 + 2D Navier-Stokes `FluidSim` + `EffectComposer`（FXAA / Bloom / DirectionalBloom / Godrays / ChromaticAberration） | 実機・ヘッドレス環境双方で 60fps 描画を維持するため、頂点シェーダー計算による `24,000` 極細表面カールノイズ粒子 + `6,000` 加算コロナフレア粒子 + 光学ブルーム大気ハロー + マウス連動流体摂動に最適化 |
| **企業ロゴ SVG** | Sanity CDN (`cdn.sanity.io`) の各社公式ロゴ SVG | 商標・外部CDN依存を避け、社名タイポグラフィ＋幾何学グリフ SVG で表現 |
| **スクロール遷移シェーダー** | `EffectComposer` 上の `barrelPincushion` UV 歪み＋RGB色収差クロスフェード | 6つの3Dオーブ間の滑らかなスケールクロスフェード＋3色背景シェーダー補間＋カメラ位置補間で表現 |

---

## 3. 視覚キャリブレーション＆残存する未確認箇所

- **画面録画（`レコーディング 2026-12-09 085247.mp4`）に基づく視覚キャリブレーション完了**:
  - ヒーロー球体（下部からせり上がる淡いピーチコーラル光球＋朱赤・白スティップル粒子＋上縁スターダスト）、01（透明ガラス＋銀虹色リブ波バンド）、02（巨大ブラッシュドシルバー回路パネル球）、03（シアン六角ハニカム球＋左上発光アイリス）、04（ラベンダー透明球＋白色星雲コア＋ピンク光弧）、05（左端の巨大イリデッセント・ミラーディスコボール）および各セクションの鮮やかな背景グラデーション・透過オドメーターを実録画フレームに合わせて調整済み。
- **残存する未確認箇所**:
  - モバイル端末固有のカメラ距離・スクロールオフセットはデスクトップ `1440×900` 基準からの推定値。
  - セクション境界の `EffectComposer` 水平リップル歪みトランジションはスケールクロスフェード＋背景補間で近似。
