# TienKung Playground

[打开在线实验室](https://bit-guan.github.io/tienkung-playground/)

交互式查看天工 3.0 与双 O6 灵巧手的桌面移箱、直接抬腕与桌角托底试验。点击力或间隙曲线可定位回放。桌角试验从单独的预托底状态开始，三段录像不构成完整搬运成功。

- **仿真回放** 包含本地 MuJoCo 4.0.1 渲染帧与部分对应数值。固定基座，使用仿真真值辅助，未在实机验证。
- **[MuJoCo WebAssembly](https://bit-guan.github.io/tienkung-playground/sim/)** 在独立 Worker 求解固定骨盆天工与双 O6，单步 0.2 ms。点击连续尝试，再用微调控件操作。每回合可导出 100 Hz 状态、控制、腕力觉和真值标签。连续离桌判读仍需离线复核。默认高清首次载入约 61 MB。性能档降低机身面数和渲染分辨率、关闭实时阴影，两档共用完整双 O6 网格。左手与右手按钮提供跟随视角，建议使用支持 WebGL2 的现代浏览器。
- **简化练习** 使用浏览器准静态二维示意，仅解释力与动作顺序。
- **Skydive** 提供可复制的探索任务。不会自动发起训练。
- **本地工作台** 仅在已配置的本机 127.0.0.1:8898 上嵌入三个本地服务。公开页面不包含后端、模型权重或原始实验轨迹。

## 运行

在仓库根目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 http://127.0.0.1:8000/ 。静态部署使用 GitHub Pages 的 main 分支根目录。

## 来源

机器人模型来自 [TienKung URDF](https://github.com/Open-X-Humanoid/TienKung_URDF) 和 [LinkerHand O6](https://github.com/linker-bot/linkerhand-urdf)。交互思路参考 [RoboPanda](https://github.com/vegetabledogzy/robo-panda) 与 [Skydive-Humanoid](https://github.com/ShengqianChen/Skydive-Humanoid)。本站独立实现，模型和运行时的修改及许可见 [NOTICE](sim/NOTICE.md)。


