const KEY='ftc-pilot-language';
const exact=new Map(Object.entries({
 '模拟赛场上的驾驶\n提升你的驾驶技巧':'Drive the field.\nBuild better instincts.',
 'FTC Pilot 是面向 FTC 的开源网页模拟器。练习驾驶、录制自动路线，也可以和 AI 或其他玩家比赛。':'FTC Pilot is an open-source FTC simulator for driver practice, autonomous routes, AI matches, and online play.',
 '自由驾驶：熟悉移动、吸球和投射。':'Free drive: practice movement, intake, and shooting.',
 '自由驾驶：W 朝 Intake，F 吸球，Space 从 HIVE 抬高端单一开口投射。录制按钮可保存你的完整自动。':'Free drive: W moves toward the intake, F collects, and Space shoots into the single opening on the raised HIVE side. Record saves a complete autonomous route.',
 '单机比赛：30 秒 AUTO → 8 秒切换 → 120 秒 TELEOP。可从“自动路线”选择本机录制的路线，或使用内置 AI；完成路线后还能重录优化。':'Solo match: 30s AUTO → 8s transition → 120s TELEOP. Select a saved route or use built-in AI, then re-record to improve it.',
 '60 秒收集与投球循环；记录练习命中，不是比赛总分。':'60-second intake and shooting cycle; hits are practice stats, not match score.',
 '90 秒投球练习，空仓自动补球；封顶 HIVE 必须从朝外单口进入。':'90-second shooting practice with automatic reloads; balls must enter the roofed HIVE through its outward-facing opening.',
 '仅手柄驾驶：依次完成摇杆方向和吸球、吐球、发射键；手柄状态和死区可在右侧查看。':'Gamepad-only practice: test movement, intake, eject, and shoot controls. Connection and deadzone appear at right.',
 '账号和战绩保存在服务器。单机练习无需登录。':'Accounts and match history are stored on the server. Solo practice requires no login.',
 '前 5 次高速碰撞不降速，之后逐步影响移动与发射；不显示血条。':'The first five hard impacts have no penalty; later impacts gradually reduce driving and shooting performance. Health is hidden.',
 '暂无房间。创建一个，邀请朋友或添加 AI。':'No rooms available. Create one, invite friends, or add AI.',
 '战绩已由服务器结算保存。规则为训练子集。':'The server has saved this result. Scoring uses the training rules subset.',
 '还没有已完成的联网比赛。':'No completed online matches yet.',
 '还没有录制路线。进入自由驾驶后按“录制自动”。':'No routes recorded yet. Enter Free Drive and select Record Auto.',
 '路线只保存在此浏览器本机。录制时的驾驶、吸球、释放和发射按时间重放；图上绿点为起点，红点为终点。':'Routes stay in this browser. Driving, intake, eject, and shoot actions replay by time; green marks the start and red marks the finish.',
 '有头模式：W 始终朝 Intake 方向。':'Robot-centric: W always moves toward the intake.',
 '无头模式：W 始终朝场地北侧，车体旋转不会改变移动方向。':'Field-centric: W always moves toward field north, regardless of robot rotation.',
 '点击一项后直接按新按键。同一设备出现重复绑定时，两项会自动交换。设置只保存在当前浏览器。':'Select an action, then press the new key or button. Duplicate bindings on the same device are swapped automatically. Settings stay in this browser.',
 '约等于操作手眼睛离地高度；只影响固定操作手视角。':'Approximate driver eye height; affects only the fixed Driver Station view.',
 '键盘、鼠标功能键、手柄功能键、移动与转向摇杆都可在主菜单“控制设置”里修改。重复绑定会自动交换，设置保存在当前浏览器。':'Keyboard, mouse, gamepad buttons, and movement sticks can all be changed in Controls. Duplicate bindings swap automatically and settings stay in this browser.',
 '辅助瞄准仍需位于本方 HIVE 抬高侧的 135° 区域。Esc 始终用于暂停/关闭；联机暂停只停止本机操作，比赛计时继续。':'Auto aim still requires the 135° zone on the raised side of your HIVE. Esc always pauses or closes; online pause stops only your controls while the match clock continues.',
 'USB / 蓝牙连接后按任意键唤醒。按键和摇杆均可在“控制设置”中修改。':'Connect by USB or Bluetooth and press any button. Buttons and sticks can be changed in Controls.',
 '此页只测试输入，不驾驶；关闭后选择「手柄练习」。死区滑块可过滤摇杆漂移。':'This page tests input only. Close it and select Gamepad Practice to drive. The deadzone filters stick drift.',
 '操作已暂停':'Controls Paused','联机比赛的计时和其他玩家仍在运行。你的机器人停止接收操作；关闭此窗口即可恢复控制。':'The online clock and other players are still active. Your robot has stopped receiving controls; close this window to resume.',
 '练习已暂停':'Practice Paused','倒计时和物理模拟均已暂停。点击右上角 × 或按 Esc 返回场地。':'The clock and physics are paused. Select × or press Esc to return to the field.',
 '驾驶与自定义控制':'Driving and Custom Controls','手柄输入测试':'Gamepad Input Test',
 '字母 / 数字 / 下划线':'Letters / numbers / underscore','至少 12 位':'At least 12 characters',
 '正在准备场地…':'Preparing field…','进入场地  →':'Enter Field  →','进入场地 →':'Enter Field →',
 '内置自动 · 不使用自定义路线':'Built-in auto · No custom route','内置 AI 自动':'Built-in AI Auto',
 '键盘 / 手柄':'Keyboard / Gamepad','自动路线':'Autonomous Routes','路线图 / 管理':'Route Map / Manage',
 '单机比赛':'Solo Match','自由驾驶':'Free Drive','计时挑战':'Timed Challenge','投球练习':'Shooting Practice','手柄练习':'Gamepad Practice',
 '不限时 · 自由探索场地':'Untimed · Explore the field','60 秒 · 练习完整循环':'60s · Practice a full cycle','90 秒 · 记录命中率':'90s · Track accuracy','测试摇杆与自定义按键':'Test sticks and custom bindings',
 '队号':'Team Number','联盟':'Alliance','瞄准':'Aim','AI 难度':'AI Difficulty','摇杆死区':'Stick Deadzone','测试手柄':'Test Gamepad','控制设置':'Controls',
 '红方 / RED':'Red / RED','蓝方 / BLUE':'Blue / BLUE','辅助瞄准':'Auto Aim','手动瞄准':'Manual Aim','入门':'Easy','标准':'Normal','挑战':'Hard',
 '帮助':'Help','菜单':'Menu','重置':'Reset','计分规则':'Scoring','暂停':'Pause','操作手视角':'Driver Station View','追尾视角':'Chase View','机头视角':'Robot View','俯视':'Top View',
 '联机大厅 · 1v1 / 2v2':'Online Lobby · 1v1 / 2v2','联机大厅':'Online Lobby','登录':'Sign In','注册账号':'Create Account','账号':'Username','密码':'Password',
 '个人资料 / 战绩':'Profile / Results','个人资料':'Profile','创建房间':'Create Room','可加入的房间':'Available Rooms','准备 / 取消准备':'Ready / Cancel','开始比赛':'Start Match','退出房间':'Leave Room','关闭大厅':'Close Lobby',
 '坐到这里':'Take Seat','添加 AI':'Add AI','移除 AI':'Remove AI','空位':'Open Seat','等待准备':'Waiting','✓ 已准备':'✓ Ready','房主':'Host','管理员':'Admin',
 '给 AI 指定自动':'Assign AI Auto','我的自动路线':'My Auto Route','保存资料':'Save Profile','退出登录':'Sign Out','服务器战绩':'Server Results','自定义头像':'Custom Avatar','← 大厅':'← Lobby',
 '娱乐碰撞损伤（非 FTC 官方规则）':'Arcade collision damage (not an official FTC rule)','娱乐损伤开启':'Arcade damage on','无碰撞损伤':'Collision damage off','比赛中':'In Match',
 '键盘 / 鼠标':'Keyboard / Mouse','手柄功能键':'Gamepad Buttons','有头 · 车头坐标':'Robot-centric','无头 · 场地坐标':'Field-centric','移动摇杆':'Move Stick','转向横轴':'Turn Stick','左摇杆':'Left Stick','右摇杆':'Right Stick',
 '恢复默认':'Restore Defaults','保存设置':'Save Settings','操作手视角高度':'Driver Station View Height','录制自动':'Record Auto','结束录制':'Stop Recording','我的自动路线':'My Autonomous Routes','选择路线':'Select Route','设为对战自动路线':'Use for Match Auto','删除此路线':'Delete Route',
 '比赛怎么得分':'How Scoring Works','得分项':'Scoring Item','分值':'Points','得分项目':'Scoring Item','红方':'Red','蓝方':'Blue','本轮练习完成':'Practice Complete','再练一轮 →':'Practice Again →','再赛一场 →':'Play Again →','返回主菜单':'Main Menu','返回房间 · 再来一局':'Return to Room · Play Again',
 '双方战平':'Draw','红方获胜':'Red Alliance Wins','蓝方获胜':'Blue Alliance Wins','平局':'Draw','红方胜':'Red Win','蓝方胜':'Blue Win',
 '练习':'Practice','练习命中数':'Practice Hits','准备接管':'Prepare to Drive','等待物理结算':'Physics Settling','已结束':'Finished','手动':'Manual','自动':'Auto','最后20秒':'Final 20s',
 'INTAKE / 待机':'INTAKE / Idle','INTAKE / 吸取中':'INTAKE / Collecting','INTAKE / 反转':'INTAKE / Reverse','手柄已连接':'Gamepad Connected','手柄未连接 · 连接后按任意键':'Gamepad Disconnected · Press any button after connecting',
 '开始比赛后不可修改':'Locked during match','请求失败':'Request failed','连接已断开，请重新打开大厅连接':'Disconnected. Reopen the lobby to reconnect.'
}));
const phrases=[
 ['无头模式：W 始终朝场地北侧，车体旋转不会改变移动方向。','Field-centric: W always points toward field north, regardless of robot rotation.'],['有头模式：W 始终朝 Intake 方向。','Robot-centric: W always moves toward the intake.'],
 ['：W 始终朝场地北侧，车体旋转不会改变移动方向。',': W always points toward field north, regardless of robot rotation.'],['：W 始终朝 Intake 方向。',': W always moves toward the intake.'],['模拟赛场上的驾驶','Drive the field'],['提升你的驾驶技巧','Build better instincts'],['手柄练习','Gamepad Practice'],['BIOBUZZ 训练场','BIOBUZZ Field'],['有头模式','Robot-centric mode'],['无头模式','Field-centric mode'],['测试手柄','Test Gamepad'],['按住吸球','Hold to Intake'],['瞄准切换','Toggle Aim'],['切换视角','Switch Camera'],['切换瞄准','Toggle Aim'],['前进','Forward'],['后退','Backward'],['左移','Strafe Left'],['右移','Strafe Right'],['左转','Turn Left'],['右转','Turn Right'],['慢速','Slow Mode'],['移动','Move'],['转向','Turn'],['吸球','Intake'],['吐球','Eject'],['投球','Shoot'],
 ['翻转','Flips'],['上筐','Scored'],['停靠','Park'],['命中率','Accuracy'],['命中','Hits'],['发射','Shots'],['模式','Mode'],['房间','Room'],['头像','Avatar'],['路线名称','Route Name'],['控制采样','control samples'],['路径点','path points'],['发射指令','shoot commands'],
 ['GitHub 仓库地址可在 index.html 中修改','GitHub repository URL can be changed in index.html'],['起点','Start'],['终点','Finish'],['首页','Home'],['空格','Space'],['左 Shift','Left Shift'],['右 Shift','Right Shift'],['按钮','Button'],['未设置','Not Set'],['关闭','Close'],['秒','s'],['次',''],['个',''],['分',' pts'],['已保存','Saved'],['未连接','Disconnected'],['已连接','Connected']
].sort((a,b)=>b[0].length-a[0].length);
const originals=new WeakMap(),attributeOriginals=new WeakMap();let language=localStorage.getItem(KEY)==='en'?'en':'zh';let internal=false;
function english(text){if(exact.has(text.trim())){const lead=text.match(/^\s*/)?.[0]||'',tail=text.match(/\s*$/)?.[0]||'';return lead+exact.get(text.trim())+tail;}let out=text;for(const [zh,en] of phrases)out=out.replaceAll(zh,en);return out;}
function translateNode(node){
 if(node.nodeType===Node.TEXT_NODE){const current=node.nodeValue;if(language==='en'&&/[\p{Script=Han}]/u.test(current)){originals.set(node,current);internal=true;node.nodeValue=english(current);internal=false;}else if(language==='zh'&&originals.has(node)&&current!==originals.get(node)){internal=true;node.nodeValue=originals.get(node);internal=false;}return;}
 if(node.nodeType!==Node.ELEMENT_NODE)return;
 for(const attr of ['placeholder','title','aria-label'])if(node.hasAttribute(attr)){let saved=attributeOriginals.get(node)||{};if(language==='en'&&/[\p{Script=Han}]/u.test(node.getAttribute(attr))){saved[attr]=node.getAttribute(attr);attributeOriginals.set(node,saved);node.setAttribute(attr,english(saved[attr]));}else if(language==='zh'&&saved[attr]&&node.getAttribute(attr)!==saved[attr])node.setAttribute(attr,saved[attr]);}
 for(const child of node.childNodes)translateNode(child);
}
function applyLanguage(){document.documentElement.lang=language==='en'?'en':'zh-CN';translateNode(document.body);const button=document.getElementById('language-toggle');if(button){button.textContent=language==='en'?'语言 · 中文':'Language · EN';button.setAttribute('aria-label',language==='en'?'切换为中文':'Switch to English');}}
const button=document.createElement('button');button.id='language-toggle';button.className='quiet language-toggle';button.addEventListener('click',()=>{language=language==='en'?'zh':'en';localStorage.setItem(KEY,language);applyLanguage();});document.querySelector('.header-actions')?.prepend(button);
let translationQueued=false;
new MutationObserver(()=>{
 if(internal||language!=='en'||translationQueued)return;
 translationQueued=true;
 setTimeout(()=>{translationQueued=false;translateNode(document.body);},300);
}).observe(document.body,{subtree:true,childList:true,characterData:true});
applyLanguage();
