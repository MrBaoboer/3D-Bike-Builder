# 安全策略

## 攻击面

**纯静态站点。** 没有后端、没有账号、没有数据库、没有服务端渲染。产物是一份 HTML、两个 JS chunk、一份 CSS，加一个约 3 MB 的压缩模型文件。

**不向任何外部域名发请求。** 没有 CDN、没有外链字体、没有统计、没有第三方脚本。生产产物注入一条 CSP（`vite.config.js`，同时在 `vercel.json` 通过 HTTP 响应头补齐 `frame-ancestors 'none'` 与 `X-Frame-Options: DENY`）：

```
default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' blob:; img-src 'self' data: blob:;
object-src 'none'; base-uri 'self'; form-action 'none'
```

`'wasm-unsafe-eval'` 仅允许 WebAssembly 编译（供随包内联的 `MeshoptDecoder` 解码压缩网格），JS `eval` 与内联脚本依然封死；`blob:` 给 GLTFLoader 读取内嵌贴图；`data:` 给首页那枚矢量 SVG favicon。

**没有 cookie，不做追踪。** localStorage 里只有设备偏好（`bike.v1.state`：深浅主题、声音开关、首次提示）与一份纯本地的装配断点（`bike.v1.run`），随时随「从头再来」清空，从不外发。

**音效是实时合成的**，不加载任何音频文件。

## 算漏洞的

- DOM 注入：界面层用 `innerHTML` 铺模板，如果哪一处把外部可控的字符串拼了进去
- CSP 绕过，或者某次改动让产物开始向外部域名发请求
- 构建链污染：依赖被投毒、`npm ci` 装到非预期的东西
- 依赖里可被实际触发的漏洞，能说明在本项目里怎么触发的那种
- 非预期的数据外泄

## 不算的

- 浏览器不支持 WebGL 2 或 ES2022 导致打不开（兼容性问题，请开普通 Issue）
- 依赖扫描器报出的、在本项目里根本走不到的代码路径
- 托管平台（GitHub Pages / Vercel）自身的配置与策略
- 社会工程

## 怎么报

走 GitHub 的私密披露：仓库 **Security** 标签页 → **Report a vulnerability**。不要开公开 Issue。

## 响应

没有 SLA。收到后尽快确认，判定成立就修，修复的 PR 里说明影响范围，愿意的话在致谢里写上你的名字。

只支持 `main` 分支与线上部署的那一版，历史提交与各种 fork 不在范围内。
