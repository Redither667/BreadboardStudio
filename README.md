# 面包板工坊

[在线绘图](https://redither667.github.io/BreadboardStudio/) · [English](README.en.md) · [繁體中文](README.zh-TW.md)

面包板工坊是一个离线可用的面包板插图编辑器。打开网站即可编辑 555 双灯示例，或通过「新建」选择空白画板和其他示例。离线使用时下载 [docs/index.html](docs/index.html) 并用浏览器打开即可，无需安装依赖。

点击顶部的[查看示例](https://redither667.github.io/BreadboardStudio/?examples=amplifier&lang=zh-CN)，可以预览 4 个书中实验和 5 个基础示例。按 **1**、**2**、**3** 切换接线图、透视图和取值图。选择「在新标签页编辑」会打开示例原图，当前画布和撤销记录都会保留。示例页刷新后会还原。要保留修改，请先点「保存」下载 JSON 工程。

右上角可切换简体中文、繁体中文和英文。首次访问按浏览器偏好选择，之后记住你的选择。切换语言会保留画布、撤销记录和自定义文字。可用链接直接指定 [简体中文](https://redither667.github.io/BreadboardStudio/?lang=zh-CN)、[繁體中文](https://redither667.github.io/BreadboardStudio/?lang=zh-TW) 或 [English](https://redither667.github.io/BreadboardStudio/?lang=en)。

[四种版式](四种版式.svg)　[元件对照](元件对照.svg)　[短引脚](引脚对照.svg)　[主体位置](主体位置.svg)　[芯片缺口](芯片缺口.svg)

## 电路仿真

点击右上角的 **仿真**，直接在编辑画布上运行当前图纸或选择独立实验。进入仿真或切换电路时会自动显示全图。拖动画布可平移，用滚轮或触控板捏合缩放，按 **0** 重新显示全图。复位和切换模式都会保留当前视角。再次点击同一位置的 **退出仿真**，即可回到原来的编辑视角。

左栏可以操作开关、旋钮和传感器。点击元件，右栏会显示它的读数、最近 8 秒的曲线和参数。窄屏上可用顶部的 **控制** 和 **详情** 打开两栏。在实物图上左右拖动电位器旋钮可调节滑片，0% 和 100% 分别接通端子 2 和 3。点开关、按钮或单个拨码，第二版和第三版的实物图都会同步显示状态。可以暂停、调速或每次前进 0.1 秒。切换模式、修改参数或点「复位」会清除电荷和损坏，开关回到初始位置。

- **理想仿真**忽略漏电和损坏。试试[电容保压](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=ideal&lang=zh-CN)，运行一秒后断开 S1，C1 两端仍保持约 9 V。
- **半理想仿真**给电容并联漏电电阻。打开[同一电路](https://redither667.github.io/BreadboardStudio/?sim=hold&simMode=semi&lang=zh-CN)，10 μF 电容通过约 5.33 MΩ 放电，断开 S1 约 10 秒后剩约 7.46 V。还可以比较 [555 双灯](https://redither667.github.io/BreadboardStudio/?sim=timer&simMode=semi&lang=zh-CN)的闪烁周期。
- 运行[电阻过载](https://redither667.github.io/BreadboardStudio/?sim=overload&simMode=semi&lang=zh-CN)，150 Ω 电阻在 9 V 下消耗 0.54 W，超过默认的 0.25 W。持续过载时热负荷逐渐上升，达到 100% 时按烧毁开路处理。把额定功率改成 1 W，再运行一次对比。中途降低功耗可以让尚未烧毁的元件冷却。

半理想模式根据容量、型号、LED 颜色和直径自动取值。点击参考型号可打开手册。手动改过的字段旁有圆点，其他字段仍会跟随元件变化。点击「将参数保存到图纸」保留改动，旧图纸上的自定义参数也会保留。要重新跟随规格，点「恢复自动取值」并保存。仿真电荷和损坏状态不会写入工程。

**参考元件与取值**　漏电按手册上限或绝缘电阻下限线性折算，实际样品可能小得多。电容容量 C 用 μF，额定电压 V 用伏特，漏电上限用 μA。

- [Panasonic M-A](https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf) 电解电容在 20 °C 施加额定电压 2 分钟后，6.3–100 V 系列取 max(0.01 CV, 3)，160–450 V 系列取 0.06 CV + 10。等效漏电电阻为额定电压除以漏电上限。小于 10 μF 默认选 50 V，其余选 16 V。
- [KEMET Goldmax C32X X7R](https://content.kemet.com/datasheets/KEM_C1050_GOLDMAX_X7R.pdf#page=4) 陶瓷电容按 25 °C、额定电压 120 秒的绝缘电阻下限计算。小于 0.18 μF 取 min(1000/C, 100000) MΩ，其余取 min(100/C, 10000) MΩ。4.7 μF 及以下默认选 50 V，更大选 25 V。
- [YAGEO CFR-25](https://www.yageogroup.com/component-documentation/download/specsheet/CFR-25JR-52-3K3#page=3) 电阻和 [Bourns 3296](https://www.bourns.com/docs/Product-Datasheets/3296.pdf) 电位器分别取 70 °C 下的 0.25 W 和 0.5 W。
- [Vishay 1N4148](https://www.vishay.com/docs/81857/1n4148.pdf) 在 25 °C 的反向漏电上限为 25 nA（20 V）和 5 μA（75 V）。[1N4001–1N4007](https://www.vishay.com/docs/88503/1n4001.pdf) 按各自反向耐压取 5 μA 上限，平均整流电流上限为 1 A。
- LED 按 3 mm 和 5 mm 分别查表。例如红色 [Kingbright WP7113ID](https://www.kingbrightusa.com/images/catalog/SPEC/WP7113ID.pdf#page=2) 在 10 mA 下典型压降为 1.9 V，最大直流电流 30 mA，最大功耗 75 mW。

**三极管脚序**　选中三极管，在「引脚顺序」下方查看三根管脚各自的孔号。自动模式按参考封装选择，例如 TO-92 的 [PN2222A](https://www.onsemi.com/download/data-sheet/pdf/pn2222a-d.pdf) 为 EBC，[P2N2222A](https://www.onsemi.com/download/data-sheet/pdf/p2n2222a-d.pdf) 和 [BC547](https://www.onsemi.com/download/data-sheet/pdf/bc550-d.pdf) 为 CBE，[2SA1015](https://www.cieri.net/Documenti/Data%20Sheets/Transistors/2SA1015%20%28Toshiba%29.pdf) 为 ECB。脚序指图纸中的三个引脚槽位，旋转后仍跟随元件。同名管可能因厂商和封装不同而改变脚序，旧图中的 2N2222 默认借用 PN2222A。请按手中实物的手册核对。可手动指定六种排列，改序保持插孔不动，绘图和仿真共用此映射。选回「自动」即可跟随型号。

**动手试验**　从仿真下拉菜单选择实验，点「在画布中编辑」可以改线，原图可撤销恢复。

- [双管交替闪光](https://redither667.github.io/BreadboardStudio/?sim=transistors&simMode=semi&lang=zh-CN)用两只 NPN 交替驱动 LED。为避免完全对称的初值，复位时将一只耦合电容预充至电源电压的 2%。在三极管读数中观察 VBE、VCE、IB、IC 和截止、放大、饱和状态。旧版保存的双管灯和延时灯若没有脚序，请核实原图从上到下的 CBE 排列。
- 比较继电器[带续流二极管](https://redither667.github.io/BreadboardStudio/?sim=flyback&simMode=semi&lang=zh-CN)和[无续流二极管](https://redither667.github.io/BreadboardStudio/?sim=unprotected&simMode=semi&lang=zh-CN)的断电过程。闭合 S1，前进 0.1 秒，再断开。模型根据线圈电流和延时切换触点，支持 DPDT 和 4100。线圈电阻及动作时间参考 [Omron G5V-2](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g5v_2.pdf#page=2) 等手册，电感、寄生参数和三极管增益采用估值。半理想模式对超过耐压的[感性关断尖峰](https://www.ti.com/lit/an/slvae30e/slvae30e.pdf)按开路失效演示，无法预测真实峰值和损坏时间。
- [光温报警器](https://redither667.github.io/BreadboardStudio/?sim=alarm&simMode=semi&lang=zh-CN)用光敏电阻、NTC 和 LM339 控制有源蜂鸣器。[按键计数器](https://redither667.github.io/BreadboardStudio/?sim=counter&simMode=semi&lang=zh-CN)每次闭合 S1 时让 [4026B](https://www.ti.com/lit/ds/symlink/cd4026b.pdf) 前进一步，七段共阴数码管逐段响应。另支持 4011、4069、4013、4017、LM741、LM386、7805、7806、78M33 和 ULN2003 的简化模型。
- [Uno 闪灯](https://redither667.github.io/BreadboardStudio/?sim=uno&simMode=semi&lang=zh-CN)使用模拟 USB 电源。展开「Uno 程序」修改 setup 和 loop，支持 pinMode、digitalWrite、analogWrite、delay、以 digitalRead 或 analogRead 为条件的单句 if。loop 至少有一个 1–60000 ms 的 delay。D3、5、6、9、10、11 使用统一的 500 Hz PWM。仅解释此子集，不编译 C++，不访问实际[开发板](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf)。选择当前图纸时可主动保存程序。

**模型范围**　每次使用一对直流电源线、一组电池或一块 Uno。支持独立板、分段电源轨、跳线、阻容、电位器、开关、干簧管、二极管、LED 和 8 脚 555。电源短路或遇到未建模的器件时会停止计算。求解步长上限为 5 ms，按电路和开关状态缩短。

**音频**　话筒使用合成正弦波，运行时可调整频率和幅度。理想模式把扬声器视为电阻，半理想模式串联音圈电感，默认 0.2 mH 参考 [VISATON FRS 5 (8 Ω)](https://www.visaton.de/index.php/en/products/drivers/fullrange-systems/frs-5-8-ohm)。其他扬声器也用这个初值，可按实物修改。波形和 RMS 显示扬声器端电压，试听信号取自音圈电流。点「试听」以 48 kHz、1× 播放，暂停即静音。试听音量只影响播放。模型未模拟振膜、箱体和环境声学。

**教学假设**　取功率比、正向电流比和电压比的平方中最大的一项估算负荷。硅二极管正向压降近似取 0.7 V，未模拟反向击穿曲线。电解电容反接时假定限值为 1 V。统一使用 4 秒时间常数，失效一律开路。参数与失效时间只用于演示，不能据此判断实物安全。建模参考 [KEMET 电容等效电路](https://content.kemet.com/datasheets/F3101_MIL-PRF-11015.pdf#page=2)、[Vishay 电阻脉冲负载说明](https://www.vishay.com/docs/28810/pulseloadhandling.pdf)和 [TI NE555 说明](https://www.ti.com/product/NE555)。

## 书中实验

在「新建 → 书中实验」打开可编辑的接线图。下方直达链接每次都打开原图，不读写主画布的草稿。按 **2** 追踪铜条，按 **3** 查看元件参数，按 **1** 回到接线图。

| [可调延时灯](https://redither667.github.io/BreadboardStudio/?example=delay) | [光控变调器](https://redither667.github.io/BreadboardStudio/?example=light-sound) | [双级音频放大器](https://redither667.github.io/BreadboardStudio/?example=amplifier) | [电子双骰子](https://redither667.github.io/BreadboardStudio/?example=dice) |
| --- | --- | --- | --- |
| [![9 V 可调延时灯](docs/examples/delay.svg)](https://redither667.github.io/BreadboardStudio/?example=delay) | [![5 V 光控变调器](docs/examples/light-sound.svg)](https://redither667.github.io/BreadboardStudio/?example=light-sound) | [![9 V 双级音频放大器](docs/examples/amplifier.svg)](https://redither667.github.io/BreadboardStudio/?example=amplifier) | [![电子双骰子接线图](docs/examples/dice.svg)](https://redither667.github.io/BreadboardStudio/?example=dice) |
| Charles Platt，*Make: Electronics* 第三版，实验 10，第 96 页图 10-21、10-22。[可编辑 SVG](docs/examples/delay.svg) | Charles Platt，*Make: More Electronics*，实验 3，第 18 页图 3-2 和附录 B 第 343–344 页。[可编辑 SVG](docs/examples/light-sound.svg) | Charles Platt，*Make: More Electronics*，实验 12，第 88–89 页图 12-2、12-3。[可编辑 SVG](docs/examples/amplifier.svg) | Charles Platt，*Make: Electronics* 第三版，实验 23，第 225–226 页图 23-14、23-15。[可编辑 SVG](docs/examples/dice.svg) |

- **[电子双骰子](https://redither667.github.io/BreadboardStudio/?sim=dice&lang=zh-CN)** 直接在板上显示点数。点「运行」，再点右侧 S1 启动 555，再点一次 S1 停住。先点左侧 S2 接入 100 μF 电容，可以慢速观察 14 颗 LED。74HC08 让 74HC393 的两组计数器分别数到 6 就清零，74HC27 和 74HC32 把各组的 0 至 5 译成 6、1、2、3、4、5 点。第一组的 C 输出接到第二组的时钟输入，循环覆盖全部 36 种组合。
- **可调延时灯**用第三版双列电源轨。从开关中脚经 1K 电阻找到 10K 电位器的滑动端。再沿电位器下方的黄色跳线，找到与 1000 μF 电容正极相连的 2N3904 基极。按住 Alt 拖动管壳，观察引脚怎样保持在原来的孔里。
- **光控变调器**把原理图排成第二版单列接线图。绿色跳线接通 555 的 2、6 脚。PT334-6C 光敏三极管的短脚标为 C，长脚接 5 脚的控制电压节点。采用图 3-2 的 100 Ω 串联电阻和清单中的 50 Ω 扬声器。图 3-3 照片采用 63 Ω 扬声器，省略了这颗电阻。
- **双级音频放大器**按图 12-3 从上往下排列驻极体麦克风、LM741 前置放大器、10 kΩ 音量电位器和 LM386 功率放大器。按 **2**，沿两根橙色跳线找出 LM741 的 100 kΩ 反馈电阻，再沿绿色跳线从电位器滑动端找到 LM386 的 3 脚。照片只露出扬声器引线，接线图按图 12-2 补全输出支路，扬声器选用附录 B 第 345 页建议的最低阻抗 50 Ω。

四张接线图均可直接仿真，也可以改线、切换版式、导出元件清单和图片。试试[可调延时灯](https://redither667.github.io/BreadboardStudio/?sim=delay&simMode=semi&lang=zh-CN)、[光控变调器](https://redither667.github.io/BreadboardStudio/?sim=light-sound&simMode=semi&lang=zh-CN)和[双级音频放大器](https://redither667.github.io/BreadboardStudio/?sim=amplifier&simMode=semi&lang=zh-CN)。

## 《Make: More Electronics》元件

[打开新增元件](https://redither667.github.io/BreadboardStudio/?library=more&lang=zh-CN) · [打开型号预设](https://redither667.github.io/BreadboardStudio/?library=models&lang=zh-CN) · [两版外观对照](docs/examples/more-components.svg)

元件库顶部可切换「全部」「More Electronics」「面包板 130 例」和「型号预设」。筛选只改变左侧列表。以 Charles Platt 的 *Make: More Electronics* 第一版附录 B 第 343–350 页为清单，补充了以下 13 种元件。

| 类别 | 新增元件 | 参考图或实验 |
|---|---|---|
| 声音与传感 | 驻极体麦克风、有源蜂鸣器、ATS177 霍尔传感器、ITR9606-F 槽型光耦 | 图 8-1、10-2、30-2、31-4、31-6，实验 14、18 |
| 开关与调节 | 4 / 8 位拨码开关、DPDT 双刀按钮、SPDT 拨杆开关、干簧管、DS1E 双线圈磁保持继电器、ECW1J 旋转编码器 | 图 7-4、21-9、25-2、27-3、29-1、33-3、33-11 |
| 显示、连接与供电 | LED 光条、排针与排母、带引线的 9V 电池 | 图 28-2，实验 1、26、28 |

- 在右侧按数字设置拨码位置。排针或排母可设 1–40 针，须有连续可用的孔位。开关位置只影响图示。霍尔传感器和编码器可按住 Option / Alt 单独挪动外壳。
- 选中传感器后可核对端子与孔位。光耦的 A、K、C、E 参照图 31-4。磁保持继电器按图 7-4 的俯视方向标出线圈与触点。插图按孔距简化，替代型号的引脚顺序可能不同。
- 54 个型号预设包括 32 款芯片、19 款三极管和 3 款稳压器。搜索 `LM741`、`74HC164` 或 `4067B` 可直接放置，也可选中后更换预设。24 脚预设使用宽体封装。引脚数和排距可单独修改，旧工程按保存的封装打开。

部分外形尺寸对照了 [Everlight ITR9606-F](https://en.everlight.com/wp-content/plugins/ItemRelationship/product_files/pdf/DRX-0000176_ITR9606-F_Datasheet_V5.pdf)、[Bourns ECW](https://www.bourns.com/docs/product-datasheets/ecw.pdf) 和 [Lite-On LTL-2000 系列](https://media.digikey.com/pdf/Data%20Sheets/Lite-On%20PDFs/LTL-2000_Series.pdf) 的资料。元件图均由工坊的 SVG 绘图代码生成。

## 《面包板电子制作130例》

[打开这本书的元件库](https://redither667.github.io/BreadboardStudio/?library=130&lang=zh-CN)。按王晓鹏编《面包板电子制作130例》表 1-1-1 和表 1-6-1 整理了常用阻容值、卧式电位器、MG45、1N4148、3 mm LED、9012 / 9013 等三极管、555 及 4011、4013、4017、4069。可用瓷片电容的 102、103、104 标记搜索。选中芯片可查看各脚功能，三极管的三只脚都可以单独改接。

新增六脚 4100 继电器、四节 AA 电池盒、探针和触摸电极。4100 的两个 COM 端相通，参照图 1-9-18。电池数量可选 1–4 节，按每节 1.5 V 填入初始电压，可手动修改。拖动盒子可固定两端插孔单独调整位置。外形按两种版式绘制，实际封装和引脚请核对手边的器件。

电池以 2.54 mm 孔距为比例尺。[9V 电池](https://data.energizer.com/pdfs/522.pdf) 含接头为 26.5 × 48.5 mm，[四节并排电池盒](https://www.adafruit.com/product/3859) 为 62.3 × 57 mm，内装的 [AA 电池](https://data.energizer.com/pdfs/E91NA0426.pdf) 直径 14.5 mm、长 50.5 mm。新放置时主体排在板外，直接拖动外壳调整位置。

### 电源轨分段和色线

在「添加板件 → 电源轨连接」选「按板型」「分段」或「不分段」。选中已放置的板件也可切换。点数字增删断点，数字从每条轨的首孔起累计，跳过空隙。双列板可选主体统一修改，也可单独改一侧。普通图用双斜线标出断点，透视图按段显示铜条。

两种版式下，双列电源轨默认显示色线，单列电源轨（含 SYB-120 和 SYB-130）默认隐藏。选中板件，在右侧「电源轨色线」里选择「显示」「隐藏」或恢复默认。选中双列板主体可同时设置两侧，点选单侧电源轨只改这一侧。每块电源轨都会保留自己的设置，拆开、拼接或复制后仍然有效。隐藏色线会保留 X、Y 标记和分段符号。

| 板型 | 孔数 | 默认 | 选「分段」后每条轨的初始孔数 |
| --- | ---: | --- | --- |
| [SYB-120](https://electropeak.com/bread-board-8-5-46-175mm) | 700 | 不分段 | 25 + 25 |
| [SYB-130](https://szhenghongtong.en.made-in-china.com/product/MQkRanzUuYhX/China-Syb-130-760-Point-Solderless-Breadboard.html) | 760 | 分段 | 20 + 15 + 20 |
| [MB-102 类双列板](https://www.handsontec.com/dataspecs/m102-830-bread-board.pdf) | 830 | 不分段 | 25 + 25 |

SYB-130 依原书图 1-2-4，X、Y 轨在第 23、41 列后断开。SYB-120 的分段预设采用[常见的 5 组加 5 组布局](https://www.kyicvs.khc.edu.tw/kyicvs/images/ckfinder/files/20221116_131301.pdf#page=16)，同型号实物可能不同。830 孔板沿用下文 BB830 的几何参数。旧图纸原有的连续轨保持连通。

## 画图

1. 在右侧独立选择第二版或第三版、每侧单列或双列电源轨。色线可单独开关。单击空白处能看到行数、标签和背景设置。
2. 从元件库拖到画布，或先选元件再点击孔位。按 R 旋转。选中元件后拖动本体或端点定位，双击修改参数，拖动参数标签可单独排版。
3. 按 W 后依次点击跳线的起点和终点，途中按住 Shift 点击可添加折点。画完可继续接线，点击选择工具退出。选中已有跳线，拖动白点添加折点，拖动实心点调整，双击实心点删除。右侧可设置颜色及路线。
   折点靠近孔时会吸附到孔心，孔间可自由放置。按住 **⌥ / Alt** 可临时暂停吸附，也可在绘制或选中跳线时关闭右侧的「折点吸附到孔心」。只有跳线两端接入电路。
4. 按 T 添加文字。按 1、2、3 在接线、透视、取值图间切换。透视图按实际插入的引脚点亮铜条，取值图隐藏跳线和电源线。
5. 按住空格拖动平移，按 0 适合窗口。按 Esc 结束工具。使用 ⌘ / Ctrl 加 Z 撤销、Shift 加 Z 重做、D 创建副本、S 保存工程。撤销与重做保留当前视角。

**直接连接两脚**　选择两脚元件，从起点孔拖到终点孔。单击仍按默认间距放置。也可以先用跳线工具标起点，然后选择两脚元件，再点终点。轻触按钮保持两个孔距。

**复制粘贴**　按住 Shift 单击可增选或取消选中元件。用 ⌘ / Ctrl + C 复制，指向目标孔位，按 ⌘ / Ctrl + V 粘贴。整组保持原有相对位置、走线折点和主体偏移，自动分配新位号。找不到能放下整组的空孔时，原图保持不变。选中板件时，复制整组拼接板及安装在组内的元件，粘贴到画布右侧。通往其他独立板的导线留在原图。

在「常用元件」里选择**电源线**，点击任意插孔或空白处，每次放一根。电源轨和 Arduino 的 GND 孔会自动识别极性，按住 ⌥ / Alt 可关闭吸附。选中后可改极性和文字，拖动圆头调整方向和长度，拖动白点改接，拖动线身整体移动。旧工程和可编辑 SVG 里的电源标记会自动转换成独立电源线。

放置前可在右侧选择八个方向之一，或点方向盘中央的「自动」，按孔位决定朝向。长度以孔距为单位，放置前设定的值会用于本次会话中后续放置的电源线。选中已有电源线后，只调整这一根。「默认长度」会保留当前方向，随版式和孔位调整线长。

在 Mac 触控板上，双指滑动平移画布，捏合时以指针所在位置为中心缩放。按住 ⌘ 或 Ctrl 滚动也能缩放。若鼠标滚轮被识别为触控板，可在「操作指南」的「滚动操作」中选择「鼠标滚轮缩放」。偏好保存在当前浏览器。

## 多块面包板与 Arduino

在「新建」里可以直接试用 [Uno 接小板](docs/examples/uno.svg) 和 [跨板外接元件](docs/examples/external.svg)。这两份 SVG 也能下载后用「打开」继续编辑。

- 在元件库顶部点「添加板件」，可选 170 孔小板、400 或 830 孔双列板、SYB-120、SYB-130、自定义单列板、无轨板、电源轨和 Arduino Uno R3。勾选「用所选板件新建图纸」可从单独一块板开始。
- 点选板面空白处、电源轨或 Uno，按 **R** 顺时针旋转 90°，也可在「朝向」中直接选 0°、90°、180° 或 270°。已拼接的板件一起移动和旋转，元件和引脚跟随原来的孔位。如果旋转后会重叠，工坊会平移选中组让出间距，其他板件保持原位。
- 新建板件默认没有接头。只要有一侧是平边，就允许不同长度、错位或反向拼接。沿边至少重叠 3 个孔距才会吸附，避免两个角碰到就连在一起。
- 在板件属性中开启「公母接头」，0° 时左、上为公榫，右、下为母槽。卡扣随板件旋转，右侧箭头标出当前方向。双方都开了接头时，板件必须等长、整边对齐，公榫对准母槽。如果现有接缝不满足条件，先拆开再开启。双列板主体的开关也会设置两侧同向安装的独立电源轨，单独选中电源轨可另行设置。
- 拖动板件使长边或短边对齐后松手，或在右侧选目标和拼接方向。按住 Alt 可关闭吸附。各板铜条保持独立。长边错开时保留拖动位置，电源轨首尾相接时优先对齐孔列。
- 单击双列电源轨或板面，在右侧选择要拆开的接缝。每条电源轨含正负两列，可以移到另一侧，已连接的跳线跟随对应插孔。两块板可共用一条双列电源轨，或保留各自的电源轨并排拼接。常规自定义板可在板件属性中切换单列和双列。400 和 830 孔预设按固定规格绘制。
- 跳线、扬声器、蜂鸣器、电池和「外接元件」可跨接独立板件。选中后拖动两端白点改接。外接框可直接拖动，双击改字，输入 `|` 换行。独立板之间的元件不会带动另一块板。若拆开后会有小元件跨板，工坊会提示先移开该元件。
- Uno 默认 USB 口朝上，可独立旋转。按 W 后点选排针即可接线，悬停可查看接点名称。两侧主排针、两组 ICSP 和 JP2 共 48 个接点，JP2 用空焊盘表示。USB-B 和圆形直流电源插座按外形绘制。板载 ATmega328P、复位键和指示灯随板移动。
- 旧工程在首次移动、旋转或拆装板件时转换为多板格式。请用新版打开多板 JSON 和带工程数据的 SVG。

## 独立移动元件主体

按住 ⌥ Option 或 Alt 拖动外壳，插孔保持固定。也可以选中元件，在右侧将「拖动范围」改为「仅主体」。此时方向键每次移动 0.1 个孔距，按住 Shift 每次移动半个孔距。「复位主体」恢复自动位置。普通拖动仍可移动整个元件。

选中三极管，拖动三个白点可分别改接发射极 E、基极 B、集电极 C。悬停或拖动时，状态栏会显示引脚和孔号。E、C 在同一行或列且相距两格时，工坊会以两脚中点为原点，沿垂线识别 B 的 **−2、−1、0、+1** 四档偏移。点击偏移值只移动 B。其他排列采用自由布局，E、C 不满足条件时会收起偏移选项。手动定位过的管壳会留在原处，点击「复位主体」可按当前三脚位置重新排放。

将主体拖过引脚所在的直线，或点击「翻到另一侧」，即可看到第三版第 98 页图 11-2 的两种侧面。可试试「新建」里的双管交替闪光示例，再切换至第三版。

LED、陶瓷电容、电解电容、电阻、整流二极管、信号二极管、热敏电阻、光敏电阻和扬声器也能单独移动主体。手动摆放后再拖动某个引脚，主体的位置保持不变。芯片、按钮等固定封装按整件移动。

## 引脚、尺寸与极性

电阻、整流二极管、信号二极管和干簧管的本体长度固定。把两个引脚拖到相邻孔时，本体会移到插孔的一侧，金属引脚折回原孔。拉开孔距后，会按当前画法自动调整引脚。若要保留弯脚，选「引脚布局 → 固定弯脚」。按「翻到另一侧」可避开旁边的元件。

两个版本共用插孔、引脚次序和电容朝向。LED、陶瓷电容和电解电容根据外壳大小及跨度自动保留短引脚。第二版的 LED 跨两个孔距时默认用直脚，第三版的灯罩更大，此时仍用弯脚。右侧可选「固定弯脚」，也可将元件翻到另一侧，两个落点不变。「对调极性」交换两个引脚的身份。电解电容在第二版标正极，第三版标负极。LED 在两版都标正极。

芯片的「缺口样式」独立于型号和引脚数。新芯片与未设置缺口的旧工程默认使用浅缺口，如第三版第 181 页图 18-6 的 555 和 4026B。可单独选择图 8-5 中 74HC01 的深缺口。换版、改变脚数或重新打开工程会保留选择。

电容的「外壳尺寸」默认跟随容量。选小、中或大可锁定，改容量、换版和保存重开均保留选择。下面的分档用于排图，实际封装可手动指定。

| 元件 | 小 | 中 | 大 |
|---|---|---|---|
| 陶瓷电容 | ≤ 10 nF | > 10 nF 且 ≤ 100 nF | > 100 nF |
| 电解电容 | ≤ 10 μF | > 10 μF 且 ≤ 100 μF | > 100 μF |

支持 pF、nF、μF、µF、uF、mF、F，也可写 4u7。没有单位时按 μF 处理，无法识别的文字暂用中号。电阻可写 470、4.7K、4k7 或 1M，色环随阻值更新。超过两位有效数字的阻值保留标签并省略色环。

## 画板与文件

- 左右接线区各五孔，中间相距三个孔距。每侧一列或两列电源轨，沿竖向每五孔空一格。由双列改为单列前，请移开连接在内轨的引脚。切换版本本身不改变电源轨数量。
- 工坊用于绘制插图。透视图按各轨的断点分别高亮，重复插孔会提示并允许叠放。暂不支持自动布线或实物封装校验。标签及密集元件可能需要手动排开。
- 在右侧「画布背景」选择书本蓝或白色，底色会铺满绘图区。导出 SVG 和 PNG 时可单独选择书本蓝、白色或透明。预览中的棋盘格表示透明区域，导出设置仅对这一次生效。旧版透明工程在白色画布上打开，默认仍导出透明底。
- 「保存」下载可编辑的 JSON 工程。「导出」下载当前视图的 SVG 或 PNG。单张 SVG 保存了工程数据，也能用「打开」继续编辑。外部软件如删除 SVG 的 metadata，仍可用 JSON 恢复。附带的对照图仅供预览。
- 工坊尝试在当前浏览器中保留一份草稿。换浏览器、换目录、使用隐私模式或清理网站数据前请保存工程。「元件清单」可导出 CSV。

## 图形依据

- Charles Platt《爱上电子学》第二版中文版，图 2-10、2-11 的实物结构，图 2-62、2-63 的装配与元件图例，图 2-108、2-109、4-12 至 4-14、4-24 的画法。
- Charles Platt, Make: Electronics, 3rd ed.，图 6-9、6-10 的实物结构，图 8-5 的元件图例，以及图 11-2、11-3、16-3、16-17、18-2、18-6 和 19-3 的元件、接线与标注。
- 内置元件用代码绘制，按孔距确定比例。两种画法参考上述插图。第三版单列和第二版双列为扩展设计。本项目为独立制作，与作者和出版社无隶属关系。公开版本不含书页、书中提取的轮廓或字体。

小板、外接框和 Uno 分别参考第三版图 6-8、27-2、29-2 和 29-9。长短边拼接和可拆电源轨参考 [Adafruit 400 孔板](https://www.adafruit.com/product/64)，卡扣参考 [BB830 的公榫和母槽说明](https://blindmakers.net/board_layouts/solderless/)。Uno R3 依据 [Arduino 官方 CAD](https://docs.arduino.cc/hardware/uno-rev3/) 和 [引脚图](https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf) 重绘。板身 68.58 × 53.34 mm，D7 到 D8 间隔 4.064 mm。

### 板件尺寸

标准板使用 2.54 mm 孔距，主孔区分两组、每组 5 列，E 列与 F 列中心相距 7.62 mm。电源轨的两列孔相距 2.54 mm，每 5 孔空 1 格。

| 参考板件 | 外形尺寸（宽 × 长） | 主孔区 | 每列电源孔 |
| --- | --- | --- | --- |
| [Adafruit 170 孔小板](https://www.adafruit.com/product/65) | 1.4 × 1.8 英寸 | 17 行 | 无 |
| [BusBoard BB400](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB400%29-Datasheet.pdf) | 54.3 × 84 mm | 30 行 | 25 孔 |
| [BusBoard BB830](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB830%29-Datasheet.pdf) | 54.6 × 165.1 mm | 63 行 | 50 孔 |

两份规格表未给出统一的电源轨中心距。工坊按两种整板宽度、BB400 图中的 34.54 mm 主体宽度和 [BB630](https://www.busboard.com/BB630) 的 35 mm 主体宽度估算，取平均值约 44.61 mm 作为左右两组电源轨的中心距，方便跨规格拼接。每块板多出的宽度分配给两侧边缘。轨道和主板的接缝、卡扣形状均为插图近似。自定义双列板保留主孔区与内轨相距 3 个孔距的布局。旧图保留板壳范围，校正偏心的电源轨时，已接线的引脚跟随原孔。

## 外观和本地数据

「绘图样式 → 元件外观 → 导入外观…」可载入本地外观 JSON 文件。格式见 [artwork.js](src/artwork.js)。应用在浏览器内处理文件，不会向网站上传工程或外观。使用同一域名的页面共享浏览器存储，处理敏感图纸时可以使用离线版。导出的 SVG 包含图形及可编辑的工程信息。工程 JSON 不包含外观包，在另一台设备上继续编辑时可以单独导入。

## 构建和检查

修改 src 后运行以下命令。构建和模型测试仅用 Node.js。浏览器检查另需 Playwright 与 Chrome，使用临时浏览器配置和临时目录。

```sh
node build.mjs
node tests/model.cjs
node tests/simulation.cjs
node tests/lab.cjs
node tests/lab-ui.cjs
node tests/controls-ui.cjs
node tests/simulation-ui.cjs
node tests/sim-view.cjs
node tests/assemblies.cjs
node tests/power.cjs
node tests/experiments.cjs
node tests/more.cjs
node tests/more-ui.cjs
node tests/kit130.cjs
node tests/kit130-ui.cjs
node tests/browser.cjs
node tests/bends-ui.cjs
node tests/boards.cjs
node tests/gallery.cjs
node tests/navigation.cjs
node tests/locales.cjs
node tests/performance.cjs
```

性能检查在 Chrome 里分别拖动 555、三块板中的电阻和整组板件，再检查透视图。默认检查拖动期间孔位节点能否复用。用 `node tests/performance.cjs 旧版.html` 可测量已有版本。比较同一台机器上的 `taskMsPerMove`，它统计每次指针移动平均占用渲染进程主线程的毫秒数。

GitHub Pages 从 main 分支的 docs 目录发布。构建时会更新 docs/index.html、对照图和本地的面包板工坊.html。若根目录有 artwork.local.json，只有本地 HTML 会内嵌该文件。请保持本地文件处于 Git 忽略列表内。

[simulation.js](src/simulation.js) 负责电路求解与失效计算，[sim-devices.js](src/sim-devices.js) 定义器件模型和 Uno 指令，[sim-ui.js](src/sim-ui.js) 负责仿真界面，[sim-controls.js](src/sim-controls.js) 绘制可操作的元件，[sim-audio.js](src/sim-audio.js) 处理试听，[locale.js](src/locale.js) 管理界面语言，[model.js](src/model.js) 定义孔位和工程，[boards.js](src/boards.js) 负责板件与连接，[experiments.js](src/experiments.js) 定义基础示例和书中实验，[panels.js](src/panels.js) 绘制板件和外接框，[board-ui.js](src/board-ui.js) 负责拼接操作，[profiles.js](src/profiles.js) 绘制元件，[render.js](src/render.js) 组合画板和图形，[canvas.js](src/canvas.js) 更新编辑画布，[ui.js](src/ui.js) 与 [editor.js](src/editor.js) 负责交互。
