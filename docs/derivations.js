// Each frame cites a range inside its tour node. Explanations, including
// backwards derivations, are authored mathematics, not Lean tactic states.
(function (root) {
  'use strict';
  const frame = (id, lines, en, zh, whyEn, whyZh) => ({ id, lines, title: [en, zh], why: [whyEn, whyZh] });
  const erdos = {
    parameter: [
      frame(
        'seed',
        [41, 41],
        'Can one number generate infinitely many solutions?',
        '能用一个数造出无穷多组解吗？',
        'Choose any integer a ≥ 2. We need six different indices whose two triples give the same product of central binomial coefficients. The construction fixes a distant pair using c. We will derive this choice in step 4.',
        '任取整数 a ≥ 2。我们要凑出六个互异的下标，分成两组，让各组三个中央二项式系数的乘积相等。先用 c 留出一对较远的下标，第 4 步会倒推出它的公式。'
      ),
    ],
    family: [
      frame(
        'pairs',
        [85, 85],
        'Move two indices up and one down',
        '两列上升，一列下降',
        'Put one triple on each row. Going down the columns, the outer indices each increase by one, while the middle index decreases by two. These tiny shifts will let us compare enormous products.',
        '每行是一组三元组。从上往下看，左右两列各加一，中间一列减二。只需处理相邻项的比值，就能比较两个巨大的乘积。'
      ),
      frame(
        'target',
        [85, 85],
        'Turn indices into factors',
        '把下标变成乘积中的因子',
        'B(n) counts ways to pick n objects from 2n. Replace each index by B of that index and multiply across a row. We owe two proofs, one about the six inputs and one about the two outputs.',
        'B(n) 表示从 2n 个物体中选 n 个的方式数。把每个下标换成对应的 B 值，再横向相乘。接下来分两支，先看六个输入是否互异，再看两行输出是否相等。'
      ),
    ],
    distinct: [
      frame(
        'order',
        [90, 92],
        'Sort the six indices',
        '把六个下标排成一行',
        'Every adjacent gap is positive. In particular, 2a − (a+1) = a−1 ≥ 1 and c − (2a+2) = 8a²+6a−1 > 0. A strictly increasing list has no duplicates.',
        '相邻两项之差都为正。最容易碰撞的一对相差 a−1 ≥ 1，而 c 与 2a+2 相差 8a²+6a−1 > 0。严格递增就排除了所有重复。'
      ),
      frame(
        'collision',
        [92, 92],
        'Why start at two?',
        '为什么从 2 开始？',
        'Try a = 1 outside the theorem. The two middle inputs a+1 and 2a coincide even though the products still agree. The lower bound protects the distinctness condition.',
        '试试定理范围外的 a = 1。此时 a+1 和 2a 都等于 2，乘积却仍然相等。这就解释了下界在互异性证明中的作用。'
      ),
    ],
    identity: [
      frame(
        'divide',
        [46, 50],
        'Compare the products one column at a time',
        '逐列相除，目标变成 1',
        'Each B(n) is positive because there is at least one way to choose n of 2n. Divide the top product by the bottom one. The products match exactly when the three column ratios multiply to 1.',
        '从 2n 个物体中总能选出 n 个，所以 B(n) > 0。用上排乘积除以下排乘积，分母一定非零。两排相等，当且仅当三列比值之积为 1。'
      ),
      frame(
        'factorial',
        [52, 67],
        'Cancel the shared factorials',
        '约去相同的阶乘',
        'Write B(n) = (2n)! / (n!)². Increasing n by one adds two factors upstairs and two downstairs. The old factorials cancel. Then 2n+2 = 2(n+1) removes one more factor.',
        '写成 B(n) = (2n)! / (n!)²。下标加一，分子多两个因子，分母也多两个。先约去旧的阶乘，再用 2n+2 = 2(n+1) 约去一项。'
      ),
      frame(
        'twice',
        [52, 64],
        'Bridge the two-step gap',
        '中间一列要跨两步',
        'Write R(n) = B(n+1)/B(n). Insert B(2a+1) between the two terms. It cancels, leaving R(2a+1) times R(2a). Factor 2a+2 as 2(a+1) to simplify.',
        '记 R(n) = B(n+1)/B(n)。插入 B(2a+1)，让它在分子、分母各出现一次。于是中间列等于 R(2a+1) 乘 R(2a)，再把 2a+2 拆成 2(a+1)。'
      ),
      frame(
        'cancel',
        [52, 54],
        'Which factors disappear?',
        '哪些因子可以跨列约掉？',
        'The two outside columns use 1/R. Match a+1 and 2 across the first two fractions. Both copies of 2a+1 stay downstairs. Set d = (2a+1)² and use (4a+3)(4a+1) = (4a+2)²−1 = 4d−1.',
        '两侧取 R 的倒数。前两列中，a+1 和 2 都能上下配对，两个 2a+1 都留在分母。记 d = (2a+1)²，用平方差把 (4a+3)(4a+1) 写成 (4a+2)²−1 = 4d−1。'
      ),
      frame(
        'solve',
        [68, 71],
        'Where did the quadratic come from?',
        '那个二次式是怎么想到的？',
        'Work backwards with c unknown. For the ratio to be 1, subtract its denominator from its numerator and demand zero. The 4dc terms disappear. Lean starts with c already chosen and checks the identity by substitution.',
        '先把 c 当未知数倒推。比值要等于 1，就让分子减分母等于 0。展开后两个 4dc 抵消，剩下关于 c 的一次方程。Lean 原文直接代入已选好的 c 验算。'
      ),
      frame(
        'balance',
        [69, 73],
        'Substitute and recover equality',
        '代回去，恢复乘积等式',
        'With c = 2d−1, the two sides both become 2d(4d−1). The denominator is positive, so the ratio equals 1. Multiply back by the positive bottom product to finish this branch.',
        '代入 c = 2d−1 后，分子分母都变成 2d(4d−1)。分母为正，所以比值为 1。再乘回原先除掉的正数，就得到两排乘积相等。'
      ),
    ],
    valid: [
      frame(
        'both',
        [78, 93],
        'A solution needs both checks',
        '两项检查必须同时通过',
        'The definition uses ∧. For every a ≥ 2 the sorted list passes the first test and the ratio identity passes the second. Try changing just one input to see each test fail independently.',
        '解的定义用的是逻辑与 ∧。对任意 a ≥ 2，严格排序保证互异，比值恒等式保证乘积相等。分别改动参数和 c，就能看到两项检查如何各自失效。'
      ),
    ],
    injective: [
      frame(
        'recover',
        [100, 101],
        'Can two choices produce the same pair?',
        '换一个参数，会得到同一组解吗？',
        'Name the ordered pair of lists F(a). If F(a) = F(b), the first entries of the left lists agree. Those entries are a and b themselves. This recovers the parameter and proves injectivity.',
        '把这对有序列表记成 F(a)。若 F(a) = F(b)，两份左列表的第一项必然相同。这两项恰好是 a 和 b，所以 a = b。这就证明了单射。'
      ),
    ],
    finish: [
      frame(
        'infinite',
        [98, 102],
        'Every new parameter adds a solution',
        '每个新参数都带来新解',
        'Map each natural n to F(n+2). Injectivity gives an infinite image. Every point in that image passes both checks, so the set of all solutions contains an infinite subset and is itself infinite.',
        '把每个自然数 n 映到 F(n+2)。单射保证像集无限，前面的两项检查保证像集中的每一项都是解。因此全部解包含一个无限子集，自身也必然无限。'
      ),
    ],
  };
  const critical = {
    zero: [
      frame(
        'exclude',
        [47, 49],
        'Which zeros are in scope?',
        '我们在讨论哪些零点？',
        'Given nonvanishing to the right of ½ (h), we want to prove Re s = ½ for a zero of ζ. Exclude 1 and the trivial zeros −2, −4, … . Also ζ(0) = −½, so s cannot be 0. We will need this for the reflected zero.',
        '假设 ½ 右侧满足无零点前提 h，目标是证明 ζ 的非平凡零点 s 满足 Re s = ½。先排除 1 和平凡零点 −2、−4、……。又因 ζ(0) = −½，s 也不可能为 0。后面处理镜像时会用到这一点。'
      ),
    ],
    reflect: [
      frame(
        'complete',
        [51, 56],
        'Move the zero to the completed function',
        '先把零点传给完备函数',
        'The possible poles of the gamma factor are 0, −2, −4, … . We excluded them, so the factor is finite and nonzero here. Multiplying ζ(s) by it preserves zero. Write Λ for the completed function.',
        '伽马因子可能的极点为 0、−2、−4、……，已逐个排除。在这里该因子有限且非零。把 ζ(s) 乘上它，结果仍为零。用 Λ 表示完备函数。'
      ),
      frame(
        'mirror',
        [57, 59],
        'Reflect through the point ½',
        '绕 ½ 旋转半圈',
        'The functional equation gives Λ(1−s) = Λ(s). Since 1−s ≠ 0, the formula for ζ gives ζ(1−s) = 0 too. If s = x+iy, the new point is (1−x)−iy. Its midpoint with s is always ½. Follow the dashed lines to the real axis.',
        '函数方程给出 Λ(1−s) = Λ(s)。又因 1−s ≠ 0，代回 ζ 的公式就有 ζ(1−s) = 0。若 s = x+iy，另一个点就是 (1−x)−iy。两点的中点恒为 ½。沿虚线投影到实轴，就能读出两个实部。'
      ),
    ],
    hypothesis: [
      frame(
        'assume',
        [21, 23],
        'What does h rule out?',
        '前提 h 排除了哪里？',
        'Assume Dirichlet L-functions do not vanish to the right of ½ away from poles. The strict inequality leaves the boundary available. This assumption is supplied to the lemma and remains unproved here.',
        '假设所有 Dirichlet L 函数在实部大于 ½ 的区域内除极点外无零点。严格大于留下了边界。h 是传给这个引理的前提，本导览不证明它。'
      ),
    ],
    bound: [
      frame(
        'contradict',
        [61, 62],
        'Turn nonvanishing into a bound',
        '把无零点转成上界',
        'ζ is the L-function of the character modulo 1. For any zero z ≠ 1, suppose Re z > ½. Applying h gives ζ(z) ≠ 0, contradicting the zero. Hence Re z ≤ ½.',
        'ζ 是模 1 特征对应的 L 函数。任取零点 z ≠ 1，假如 Re z > ½，套用 h 就有 ζ(z) ≠ 0，与零点条件矛盾。因此 Re z ≤ ½。'
      ),
    ],
    upper: [
      frame(
        'left',
        [63, 63],
        'Test the original zero',
        '第一次用上界，约束原零点',
        'We have s ≠ 1 and ζ(s) = 0. Substitute s for z. Writing x = Re s, the allowed region is the entire closed half-line x ≤ ½. This alone still allows x = 0.22.',
        '已知 s ≠ 1 且 ζ(s) = 0，令 z = s。记 x = Re s，允许范围是包含端点的左半直线 x ≤ ½。仅凭这一条还排除不了 x = 0.22。'
      ),
    ],
    lower: [
      frame(
        'flip',
        [64, 64],
        'Test the reflected zero',
        '第二次用上界，约束镜像',
        'We know ζ(1−s) = 0 and s ≠ 0, so 1−s ≠ 1. Apply the same bound to 1−s. For instance, x = 0.22 would put its mirror at 0.78, inside the excluded region.',
        '已知 ζ(1−s) = 0，又因 s ≠ 0，有 1−s ≠ 1。对它套用同一上界。例如原零点的实部若是 0.22，镜像实部就是 0.78，落入禁区。'
      ),
      frame(
        'right',
        [64, 64],
        'Read the mirror constraint in x',
        '把镜像约束翻译回 x',
        'Subtract 1 from both sides, then multiply by −1. The inequality reverses. A left half-line for 1−x becomes a right half-line for x.',
        '两边同减 1，再同乘 −1，不等号随之反向。限制 1−x 的左半直线，就这样变成了限制 x 的右半直线。'
      ),
    ],
    finish: [
      frame(
        'intersect',
        [65, 65],
        'Only one real part survives',
        '两条半直线只交于一点',
        'Both tests concern the same x and must hold together. Their intersection is {½}. Lean closes this with linarith. This fixes only the real part of a zero, conditional on h.',
        '两个约束作用于同一个 x，必须同时成立。两条半直线的交集只有 {½}。Lean 用 linarith 收尾。在前提 h 下，这一步只确定零点的实部。'
      ),
    ],
  };
  const pfr = {
    input: [
      frame(
        'xor',
        [261, 265],
        'How many sums are genuinely different?',
        '这些和里有多少个不同的值？',
        'Take a nonempty finite set A in a vector space over F₂. Addition is bitwise XOR. Form all pairs, then count each sum once. The hypothesis bounds this count by K times the size of A.',
        '在二元域向量空间里取非空有限集 A。加法就是按位异或。把所有元素两两相加，再把相同的和合并。前提要求不同的和至多有 K|A| 个。'
      ),
      frame(
        'goal',
        [264, 265],
        'Cover A by translates of one subspace',
        '用同一个子空间的平移覆盖 A',
        'A translate t+H shifts all of H by t. We need a finite set c of shifts and a finite subspace H. Every point of A must be covered. Extra points are allowed. Each copy has at most |A| points and we need fewer than 2K¹² shifts.',
        '把 H 中每个点都加上 t，得到一个陪集 t+H。目标是找到有限的平移集合 c 和有限子空间 H。每个 A 中的点都要盖住，允许多盖。每份最多 |A| 个点，平移数严格小于 2K¹²。'
      ),
    ],
    finite: [
      frame(
        'span',
        [266, 276],
        'Shrink the ambient space first',
        '先把环境缩到有限空间',
        'Each of the |A| generators can be used zero or one time. Thus their span has at most 2^|A| elements, even in an infinite ambient space. The inclusion preserves sums and is injective, so neither count changes.',
        '每个生成元只需选择用或不用，张成空间至多有 2^|A| 个元素，即使原空间无限也是如此。包含映射保持加法且是单射，所以 A 和 A+A 的大小都不变。'
      ),
      frame(
        'lift',
        [277, 283],
        'Carry a finite cover back',
        '把有限空间中的覆盖送回去',
        'Apply the finite case inside the span. Map each shift and every subspace element back by inclusion. Because inclusion preserves addition, a covered point stays covered. Injectivity preserves both size bounds.',
        '在张成空间内应用有限情形。把平移和子空间中的每个点按包含映射送回去。映射保持加法，所以覆盖仍成立。单射又保留了两个大小界。'
      ),
    ],
    cover: [
      frame(
        'aux',
        [284, 291],
        'What does the auxiliary theorem buy us?',
        '结构引理已经给了什么？',
        'We use PFR_conjecture_aux as an input. It supplies an initial cover and three bounds. We do not derive that deep result here. Write m = |A| and h = |H|. The remaining obstacle is that h can exceed m.',
        '把 PFR_conjecture_aux 当作已知结果。它给出一份初始覆盖和三个界，这里不展开该引理的证明。记 m = |A|，h = |H|。剩下的困难是 h 可能比 m 大。'
      ),
      frame(
        'fork',
        [290, 294],
        'Which size condition holds?',
        '按子空间大小分两种情形',
        'Compare h with m. If h ≤ m, keep H. Otherwise, partition H into smaller translates. These two cases exhaust every possible size. The finite pictures use the span as an illustrative starting cover.',
        '比较 h 和 m。若 h ≤ m，保留 H。若 h > m，就把 H 切成更小的陪集。这两种情形覆盖所有可能。图中用张成空间举例说明初始覆盖。'
      ),
    ],
    small: [
      frame(
        'keep',
        [294, 302],
        'Case 1 · Keep the original cover',
        '情形一 · 直接保留原覆盖',
        'Here h ≤ m, so we only need to count shifts. The auxiliary bound m ≤ K¹¹h gives √(m/h) ≤ K^(11/2). Combine the powers. K is positive because A and its sumset are nonempty.',
        '此时 h ≤ m，只需要控制平移数。由引理的 m ≤ K¹¹h 得 √(m/h) ≤ K 的 11/2 次方。把指数相加。A 与和集都非空，所以 K 为正，最后一步严格成立。'
      ),
    ],
    shrink: [
      frame(
        'choose',
        [303, 312],
        'Case 2 · Choose the right power of two',
        '情形二 · 选多大的子空间？',
        'If h > m, choose H′ inside H of size q, the largest power of two at most m. A basis gives subspaces of every smaller dimension. Since the next size 2q exceeds m, we get m/2 < q ≤ m.',
        '当 h > m，取不超过 m 的最大 2 的幂 q。在 H 的一组基中选取相应数量的基向量，便得到大小为 q 的 H′。下一个大小 2q 已超过 m，所以 m/2 < q ≤ m。'
      ),
      frame(
        'split',
        [313, 316],
        'Split H into equal translates',
        '把 H 分成等大的陪集',
        'Two points belong to the same piece exactly when their difference lies in H′. Pick one representative from each piece to form u. The pieces are disjoint, all of size q, so |u| = h/q.',
        '两点同属一块，当且仅当它们的差属于 H′。每块选一个代表，组成集合 u。各块互不相交，大小都是 q，所以代表数 |u| = h/q。'
      ),
      frame(
        'translate',
        [313, 316],
        'Why does the new cover still work?',
        '拆开后为什么仍然覆盖？',
        'Write any covered point as t+y with t in c and y in H. Partitioning H writes y as r+v with r in u and v in H′. Regroup. The new shifts t+r cover every old point.',
        '任一被覆盖的点都能写成 t+y，其中 t 属于 c，y 属于 H。分块给出 y = r+v，其中 r 属于 u，v 属于 H′。重新加括号，新的平移 t+r 就能盖住原来的每个点。'
      ),
    ],
    finish: [
      frame(
        'cost',
        [317, 325],
        'How many shifts did the split cost?',
        '拆分多用了多少次平移？',
        'Each old shift pairs with each representative. Different pairs may produce the same shift, so count pairs for an upper bound. Substitute |u| = h/q and the original bound on |c|.',
        '每个旧平移都与每个代表配对。不同配对可能给出相同的新平移，所以配对数只是上界。代入 |u| = h/q，再代入引理给出的 |c| 上界。'
      ),
      frame(
        'strict',
        [326, 332],
        'Where does the strict factor 2 come from?',
        '严格小于和系数 2 从哪里来？',
        'Since q > m/2, replacing q by m/2 makes the positive fraction strictly larger. The two size ratios then simplify. Choosing q too small would break this specific estimate.',
        '因为 q > m/2，用 m/2 替换分母中的 q 会让正分数严格变大。再把两个大小比化简。如果 q 选得太小，这一步严格估计就失效了。'
      ),
      frame(
        'power',
        [333, 337],
        'Why is the exponent exactly 12?',
        '为什么最后的指数是 12？',
        'Now use the other inequality h ≤ K¹¹m. Taking a square root contributes 11/2 to the exponent. Adding 13/2 gives 12. Both cases now provide a cover with the requested size and shift bounds.',
        '现在用另一个方向的界 h ≤ K¹¹m。开平方使指数贡献 11/2，再与 13/2 相加得到 12。两种情形都得到了满足大小和平移数要求的覆盖。'
      ),
    ],
  };
  root.ProofWalkFrames = { erdos, critical, pfr };
  if (typeof module === 'object') module.exports = root.ProofWalkFrames;
})(typeof globalThis !== 'undefined' ? globalThis : this);
