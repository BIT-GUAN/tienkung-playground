# 模型修改说明与许可

**本页的模型由 TienKung Playground 修改和装配。** 固定骨盆，转换 URDF 到 MJCF，接入双手、关节耦合、驱动器、腕部力矩传感器、桌面与自由箱体。保留原实验装配的 8 对排除项，高清保留原始视觉几何，性能档用 meshoptimizer 0.24.0 锁定边界简化部分机身，双 O6 始终保留全部三角面。显示法线按角度加权并拆分锐边。仿真参数和控制器用于浏览器探索，不代表厂商实机参数。

- [Open-X-Humanoid / TienKung_URDF · tiangong3_urdf](https://github.com/Open-X-Humanoid/TienKung_URDF/tree/6ce4972dab9d59c10b18e6e739af50267624a05f/tiangong3_urdf) · [开放原子开放硬件许可证第一版](TIENKUNG-LICENSE.txt)
- [Linker Bot / LinkerHand O6](https://github.com/linker-bot/linkerhand-urdf/tree/49f26021) · [Apache 2.0](O6-LICENSE.txt)
- [Google DeepMind / MuJoCo](https://github.com/google-deepmind/mujoco/tree/main/wasm) · @mujoco/mujoco 4.0.1 单线程 JS 与 WASM · [Apache 2.0](MUJOCO-LICENSE.txt)

robot.xml 和 model.json 定义装配与控制参数。physics.gz 解压后按 model.json 的 files 表中名称、字节偏移、长度切分。hands2.gz 为共享双手，hd2.gz 和 lite2.gz 为两档机身与环境。按同名 JSON 中的偏移读取 float32 坐标、归一化 int8 法线与 uint32 三角索引，仅用于显示。

