# 知觉食谱 · Percept

个人用的饮食、食谱和身体记录。默认是严格生酮，也可以换成温和低碳、均衡控糖，或自己定净碳水上限和三大占比。红绿灯按当前策略现算，不写在食材上。第一阶段全部留在这台设备上，可以加到手机主屏幕，离线打开。没有账号，也不上传。

营养数字来自常见食物成分表的参考值，不是实验室检测。赤藓糖醇在这里按 0 净碳录入：本工具没有糖醇这一项。

## 本地运行

```bash
npm install
npm run dev
npm test
npm run build
```

开发服务器在 <http://127.0.0.1:5191>。`npm run build` 会先做类型检查，再把可安装的页面生成到 `dist/`。

## 装到手机主屏幕

用手机浏览器打开同一个地址（电脑上预览时，手机要能访问你的开发机；上线后打开部署地址）。

iPhone，Safari：点分享，选「添加到主屏幕」。从主屏幕打开后是独立窗口，状态栏和背景都是黑的。不要用微信里的内置浏览器，它加不到主屏幕。

Android，Chrome：打开菜单，选「添加到主屏幕」或「安装应用」。装好后同样是独立窗口、黑色背景。

页面允许缩放。底部导航避开了屏幕底部的横条。

## 数据放在哪

记录在浏览器的 localStorage，键名 `ketolog.v1`。内置食材和食谱不写进这份记录。记一笔时复制当时的营养，之后改食材库不会改历史。

清空站点数据、换浏览器或换设备，记录就没了。可以在「策略与导出」下载 JSON。

## 第二阶段

领域计算在 `src/domain/`，不依赖 React。云端和助手接在外面：

- 把 `createLocalStorageRepository` 换成同一个 `KetoRepository` 接口的 Supabase 或 Cloudflare D1 实现。领域层不动。
- 在这个仓库加 `mcp-server/`，用 tsx 或以后的构建结果导入 `src/domain`，提供 `get_today_status`、`get_history`、`suggest_recipes`。

以后可以直接说：`进入 Phase 2：给知觉食谱加上云端同步和 MCP Server`

## 部署

这是静态站点。构建命令 `npm run build`，输出目录 `dist`。

### Vercel

先看有没有登录：

```bash
vercel whoami
```

没有登录时，不要在无人值守的环境里跑 `vercel login`。可以先做一个会过期的临时部署，不需要账号：

```bash
npx vercel@latest deploy --temporary -y
```

命令会打印访问地址、认领链接和过期时间。认领链接不要发给别人。临时部署不能用在已经 `vercel link` 过的目录里，也不能用在 CI 里。

要长期留着，再登录并连上项目。连上之后，推送就会自动构建：

```bash
npm install -g vercel
vercel login
vercel link
vercel deploy -y --no-wait
```

`vercel deploy` 是预览。只有明确要给所有人用正式地址时，才加 `--prod`。已经连上 Git 时，推送后到 Vercel 项目页看地址；命令行已登录可以用 `vercel ls`。

### Cloudflare Pages

另一种静态托管。构建命令 `npm run build`，输出目录 `dist`。在 Cloudflare Pages 新建项目并连上仓库，或用 Wrangler 上传 `dist/`。不需要服务端。
