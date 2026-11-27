# 大小球台 · O/U Live Desk

给职业玩家用的皇冠滚球大小球分析工作台。数据来自 thscore API。

## 目录

| 路径 | 内容 |
|---|---|
| `prototype/` | 可点击原型（一次性代码，示例数据）：10 页 × 5 种风格，默认 E · 混合风格。直接用浏览器打开 `prototype/index.html`。 |
| `docs/design-brief.md` | 设计说明：用户需求、thscore 接口能力与限制、10 页规划、风格决定、正式开发架构。 |
| `tools/thscore_key_check.py` | 检查 thscore API key 能用哪些接口。key 只在隐藏输入框里输入，不会显示或保存。 |

## 原型快捷键

`1`–`0` 切换页面 · `←` `→` 切换风格 · `L` 中/英 · `N` 本页设计说明 · `?` 全部快捷键

## 检查 API key

```bash
python3 -I tools/thscore_key_check.py
```

不要把 API key 写进任何文件或提交到仓库。
