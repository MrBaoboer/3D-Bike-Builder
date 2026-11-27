# 第三方素材

## 整车模型

**Carbon Frame Bike**

- 建模：[Robert Schweier](http://www.roberts-bikes.de/)
- 实时化与动画：Felix Herbst / [prefrontal cortex](https://prefrontalcortex.de)，[Needle](https://needle.tools) 协助
- 许可：[CC BY-SA 4.0](http://creativecommons.org/licenses/by-sa/4.0/)
- 出处：`prefrontalcortex/glTF-Sample-Models` 分支 `carbon-frame-bike`，
  路径 `2.0/CarbonFrameBike/glTF-Binary/CarbonFrameBike.glb`（未压缩的 glTF-Binary 变体，原件 12,183,440 字节，SHA-256 前 16 位 `95c016737df48d1b`）
- 同一资产的 USDZ 版在 `usd-wg/assets` 的 `full_assets/CarbonFrameBike`
- 本仓库内改作文件：`public/models/CarbonFrameBike.glb`，3,208,080 字节，SHA-256 前 16 位 `bc4f5cffb453a7bf`
  （保留全部零件节点树、蒙皮油管精度与材质细节；剔除未播动画 `Holobike_Loop` 与 AR 假阴影 `Shadows`，静态网格应用 `KHR_mesh_quantization` + `EXT_meshopt_compression`，超规格把套贴图降至 1024×1024 并选择性转码高质量 WebP）

本仓库对模型的任何改作（重新导出、减面、贴图转码）同样以 CC BY-SA 4.0 发布；
`docs/shots/` 下的截图画的是这个模型，署名同上。
代码与模型是聚合而非改编，代码另按 AGPL-3.0 授权，三层界线见 [COMMERCIAL.md](../COMMERCIAL.md)。
