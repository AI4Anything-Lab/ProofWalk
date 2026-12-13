# ProofWalk

**一个等式，为什么有无穷多组解？** 亲手约去因子，倒推构造，再试着破坏一个条件。三条中英双语导览把证明拆成 36 幅图，每一幅都可以展开相关的 Lean 原文。

[打开中文图集](https://ai4anything-lab.github.io/ProofWalk/#library?lang=zh) · [English](README.md) · [贡献指南](CONTRIBUTING.md) · [方法与边界](METHODOLOGY.md)

[![在 Erdős 第 397 题的两个分式中划掉上下成对的因子，再把第三列乘回来](docs/assets/proof-zh.png)](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=zh&frame=4)

## 为什么偏偏是 49？

记 $B(n)=\binom{2n}{n}$。六个不同的下标，为什么恰好能给出两个相等的乘积？

$$B(2)\,B(6)\,B(49) = B(3)\,B(4)\,B(50)$$

1. [找出能跨列约掉的因子](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=zh&frame=4)。试试 `2a+1`。它出现了两次，为什么一次也约不掉？
2. [把最后一列的下标当成未知数](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=identity&lang=zh&frame=5)。分子减去分母，两个 $4dc$ 抵消，剩下 $2d-1-c$。取 $a=2$ 时，$d=(2a+1)^2=25$，因此 $c=49$。这段倒推解释构造的来历，Lean 原文把选好的构造代入验算。
3. [拆开解的两个条件](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=valid&lang=zh)。取 `a = 1`，乘积相等但有下标重复。试试 `c ↦ c+1`，这次哪一项失败了？再继续两帧，看如何从第一项找回参数，证明有无穷多组不同的解。

## 再试两种推理

| 导览                                        | 亲手验证哪一步                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 临界线的条件推论 · 9 帧                     | [拖动复平面上的点](https://ai4anything-lab.github.io/ProofWalk/#riemann-short-New.zeta_zeros_on_line?node=reflect&lang=zh&frame=2)，观察它和镜像的中点。到[两条半直线的交集](https://ai4anything-lab.github.io/ProofWalk/#riemann-short-New.zeta_zeros_on_line?node=finish&lang=zh)，关掉前提 `h`，看看哪些约束消失了。这里假设右侧无零点，未证明黎曼猜想。 |
| 多项式 Freiman–Ruzsa 定理的覆盖论证 · 13 帧 | [选中一个向量，切换陪集大小](https://ai4anything-lab.github.io/ProofWalk/#pfr-PFR_conjecture?node=shrink&lang=zh)。当 $m=5$ 时，为什么 2 太小、8 太大？接着看重新分组如何保持覆盖。这里从已有的结构引理出发。                                                                                                                                               |

[证明库](https://ai4anything-lab.github.io/ProofWalk/#collection?lang=zh) 收录 12 个固定版本上游仓库的 14 个阅读入口，全部配有源码关系图。上面三条有逐帧讲解，其中 [Erdős #397 的完整构造](https://ai4anything-lab.github.io/ProofWalk/#erdos-397-infinite_solutions?node=parameter&lang=zh) 共 14 帧。

在图解内按 `←` `→` 翻帧，按 `L` 对照相关 Lean 原文。「分享此步」会保留当前画面、语言和这一步相关的试探参数。朋友打开链接后，可以接着操作同一处推导。证明图下方的「分享这个实验」用于分享另一组独立场景参数。还可以查看依赖、切换节点或导出 SVG。

## 18 秒看完，随时接手

在首页点「18 秒演示」，暂停后选「亲手试试」，刚看到的参数和视角会保留下来。也可以从下面三个瞬间开始。

| 时间     | 动手试试                                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------ |
| 0–6 秒   | [沿着金线找山峰](https://ai4anything-lab.github.io/ProofWalk/#library?lang=zh&scene=critical&example=t20)。慢慢增加 $t$，靠近峰顶时 $                 | ζ(½+it) | $ 的数值怎样变化？ |
| 6–12 秒  | [找断掉的配对](https://ai4anything-lab.github.io/ProofWalk/#library?lang=zh&scene=erdos&example=a4-1)。点击「复原」，为什么所有红色断点都消失了？     |
| 12–18 秒 | [让和集变小](https://ai4anything-lab.github.io/ProofWalk/#library?lang=zh&scene=pfr&example=set-012348)。依次取消 8 和 4，看看 13 个和怎样变回 4 个。 |

点链接图标，朋友就能用同一组参数重现实验。下载按钮可以保存 **1920 × 1080 的 PNG 海报**。讲课时可切换到演示模式，点「走进证明」继续查阅各步推理与前提。

## 本地运行

直接打开 [docs/index.html](docs/index.html)，或在项目根目录运行以下命令，然后访问 [本地页面](http://127.0.0.1:8000/#library?lang=zh)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

网站已经预生成，离线可读，无需安装依赖、下载子模块或配置 Lean。访问上游原文链接需要联网。从本地文件打开时，分享按钮会复制 GitHub Pages 上的地址，避免暴露本机路径。

## 如何判断一条箭头的含义

导览图由作者按数学思路编排，节点对应固定版本中的具体行号。源码图通过文本匹配提取同文件的前置声明名和文件导入，可能出现漏项或误匹配。ProofWalk 尚未独立重跑上游工程构建或审计公理。临界线导览以右半平面内除极点外无零点为前提，只讲解最后一个推论。

欢迎用中英文[提出更正或建议下一条导览](https://github.com/AI4Anything-Lab/ProofWalk/issues/new/choose)。附上对应节点的分享链接和源码行号，一条箭头的解释也值得贡献。上游材料的署名和权利归原作者所有。详见[源码与署名](docs/notices/index.html)。
