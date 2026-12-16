---
title: 수식과 표 렌더링 확인용 초안
description: 블로그 글에서 KaTeX 수식, 표, 코드가 제대로 보이는지 확인하는 초안이다. 배포에는 포함되지 않는다.
pubDate: 2026-12-16
lang: ko
tags: [draft]
draft: true
---

이 글은 `draft: true`라서 개발 서버(`npm run dev`)에서만 보이고, 배포용 빌드에는 들어가지 않는다.

한 줄 수식: 상태 $(a, b)$는 $a^2 + b^2 = 1$을 만족한다.

블록 수식:

$$
H = \frac{1}{\sqrt2}\begin{pmatrix}1 & 1\\ 1 & -1\end{pmatrix},\qquad H^{\mathsf T}H = I
$$

| 결과 | 진폭 | 확률 |
|---|---|---|
| 0 | $\tfrac{1}{\sqrt2}$ | ½ |
| 1 | $-\tfrac{1}{\sqrt2}$ | ½ |

```js
console.log('hello');
```
