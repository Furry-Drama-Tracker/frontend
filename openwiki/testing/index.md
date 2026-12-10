# 文件

- [验证与质量门禁（无测试框架）](verification-and-quality-gates.md) - 本仓库没有测试运行器、也没有 CI 质量门禁，唯一自动化检查是 npm run lint（ESLint 9 flat config，--max-warnings 0）；本页给出 lint 的真实语义与范围、生产构建与 preview 冒烟的能力边界，以及认证/CSRF 刷新（含 429 保留登录态、访客不刷新）、QQ 登录回调、Altcha 人机校验（onPayload 监听下沉、换绑邮箱接入）、主题外观、站点版本切换、审核流转（含单集链接审核）、PWA 缓存的可勾选手工回归清单，并记录 playwright 依赖空转的风险与「manifest 不再运行时改写」等易误判预期。
