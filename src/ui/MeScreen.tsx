import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DIET_POLICIES } from '../data/policies.ts'
import { activatePolicy } from '../domain/days.ts'
import { buildAgentReport } from '../domain/report.ts'
import { emptyState, normalizeState } from '../domain/state.ts'
import type { KetoState } from '../domain/types.ts'
import { format1 } from '../domain/nutrients.ts'
import { customPolicy, ratiosCloseToOne } from '../domain/policy.ts'
import { useApp } from './context.tsx'
import { formatDay } from './format.ts'
import { readNumber } from './number.ts'
import { useBeforeUnload } from './widgets.tsx'

export function MeScreen() {
  const { state, today, route, update, replaceAll, notify } = useApp()
  const [limit, setLimit] = useState(format1(state.policy.netCarbLimit))
  const [fat, setFat] = useState(format1(state.policy.fatRatio * 100))
  const [protein, setProtein] = useState(format1(state.policy.proteinRatio * 100))
  const [carb, setCarb] = useState(format1(state.policy.carbRatio * 100))
  const [policyError, setPolicyError] = useState('')
  const [days, setDays] = useState<1 | 7>(1)
  const [importError, setImportError] = useState('')
  const [pending, setPending] = useState<KetoState | null>(null)
  const [wipe, setWipe] = useState(false)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const limitRef = useRef<HTMLInputElement>(null)
  const fatRef = useRef<HTMLInputElement>(null)
  const saved = `${format1(state.policy.netCarbLimit)}|${format1(state.policy.fatRatio * 100)}|${format1(state.policy.proteinRatio * 100)}|${format1(state.policy.carbRatio * 100)}`
  const dirty = `${limit}|${fat}|${protein}|${carb}` !== saved
  useBeforeUnload(dirty || pending !== null)

  useEffect(() => {
    setLimit(format1(state.policy.netCarbLimit))
    setFat(format1(state.policy.fatRatio * 100))
    setProtein(format1(state.policy.proteinRatio * 100))
    setCarb(format1(state.policy.carbRatio * 100))
  }, [state.policy])

  const report = buildAgentReport({
    endDate: route.date,
    days,
    today,
    policy: state.policy,
    dayLogs: state.dayLogs,
    entries: state.entries,
    weights: state.weights,
    water: state.water,
    electrolytes: state.electrolytes,
  })

  function savePolicy(event: FormEvent) {
    event.preventDefault()
    const limitN = readNumber(limit)
    const fatN = readNumber(fat)
    const proteinN = readNumber(protein)
    const carbN = readNumber(carb)
    if (limitN === null || limitN < 0) {
      setPolicyError('净碳上限要是大于或等于 0 的数字。')
      limitRef.current?.focus()
      return
    }
    if (
      fatN === null ||
      proteinN === null ||
      carbN === null ||
      fatN < 0 ||
      proteinN < 0 ||
      carbN < 0
    ) {
      setPolicyError('三项比例都要是大于或等于 0 的数字。')
      fatRef.current?.focus()
      return
    }
    const policy = customPolicy(state.policy, {
      netCarbLimit: limitN,
      fatRatio: fatN / 100,
      proteinRatio: proteinN / 100,
      carbRatio: carbN / 100,
    })
    if (!ratiosCloseToOne(policy)) {
      const sum = (fatN ?? 0) + (proteinN ?? 0) + (carbN ?? 0)
      setPolicyError(`三项比例加起来要接近 100%。现在是 ${format1(sum)}%。`)
      fatRef.current?.focus()
      return
    }
    update((current) => activatePolicy(current, policy, today))
    setPolicyError('')
    notify('已保存策略')
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report)
      notify('已复制简报')
    } catch {
      areaRef.current?.focus()
      areaRef.current?.select()
      notify('没能写入剪贴板。文本已选中，请长按复制。')
    }
  }

  function downloadJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `知觉食谱-${route.date}.json`
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    notify('已开始下载 JSON')
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1>策略与导出</h1>
        <p>
          <span translate="no">知觉食谱 · Percept</span> 只存在这台设备上。换浏览器或清掉站点数据，记录就没了。
        </p>
      </header>

      <section className="stack">
        <h2>饮食策略</h2>
        <div className="choices" role="group" aria-label="内置策略">
          {DIET_POLICIES.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={state.policy.id === preset.id}
              onClick={() => {
                update((current) => activatePolicy(current, preset, today))
                notify(`已换成${preset.name}`)
              }}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <p className="muted">自定义会沿用现在这套红绿灯阈值。三项比例加起来要接近 100%。</p>
        <form className="stack" onSubmit={savePolicy}>
          <div className="field">
            <label htmlFor="policy-net">净碳水上限（克）</label>
            <input
              ref={limitRef}
              id="policy-net"
              name="policy-net"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              autoComplete="off"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="policy-fat">脂肪比例（%）</label>
            <input
              ref={fatRef}
              id="policy-fat"
              name="policy-fat"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              autoComplete="off"
              value={fat}
              onChange={(event) => setFat(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="policy-protein">蛋白质比例（%）</label>
            <input
              id="policy-protein"
              name="policy-protein"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              autoComplete="off"
              value={protein}
              onChange={(event) => setProtein(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="policy-carb">碳水比例（%）</label>
            <input
              id="policy-carb"
              name="policy-carb"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              autoComplete="off"
              value={carb}
              onChange={(event) => setCarb(event.target.value)}
            />
          </div>
          {policyError ? <p className="error">{policyError}</p> : null}
          <button type="submit">保存策略</button>
        </form>
      </section>

      <section className="section stack">
        <h2>给助手的简报</h2>
        <p className="muted">截止到 {formatDay(route.date)}</p>
        <div className="actions">
          <button type="button" aria-pressed={days === 1} onClick={() => setDays(1)}>
            今日
          </button>
          <button type="button" aria-pressed={days === 7} onClick={() => setDays(7)}>
            最近 7 天
          </button>
        </div>
        <div className="field">
          <label htmlFor="report">简报</label>
          <textarea ref={areaRef} id="report" name="report" readOnly value={report} spellCheck={false} />
        </div>
        <button type="button" onClick={() => void copyReport()}>
          复制简报
        </button>
      </section>

      <section className="section stack">
        <h2>备份</h2>
        <button type="button" onClick={downloadJson}>
          下载 JSON
        </button>
        <div className="field">
          <label htmlFor="import-file">导入 JSON，会替换本机记录</label>
          <input
            id="import-file"
            name="import-file"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void file.text().then((raw) => {
                let parsed: unknown
                try {
                  parsed = JSON.parse(raw)
                } catch {
                  setPending(null)
                  setImportError('这不是有效的 JSON。')
                  return
                }
                const normalized = normalizeState(parsed)
                if (!normalized) {
                  setPending(null)
                  setImportError('这份 JSON 不是知觉食谱的备份。')
                  return
                }
                setImportError('')
                setPending(normalized)
              })
            }}
          />
        </div>
        {importError ? <p className="error">{importError}</p> : null}
        {pending ? (
          <div className="banner">
            <p>
              将用这份备份替换本机记录。饮食 {pending.entries.length} 条，自定义食谱 {pending.customRecipes.length}{' '}
              道，体重 {pending.weights.length} 天。
            </p>
            <div className="actions">
              <button
                type="button"
                onClick={() => {
                  replaceAll(pending)
                  setPending(null)
                  notify('已替换本机记录')
                }}
              >
                确认替换
              </button>
              <button type="button" onClick={() => setPending(null)}>
                取消
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="section stack">
        <h2>清空</h2>
        {wipe ? (
          <div className="banner">
            <p>会删掉饮食、食谱、体重、饮水和电解质。内置食材还在。策略和快捷会回到默认。</p>
            <div className="actions">
              <button
                type="button"
                onClick={() => {
                  replaceAll(emptyState())
                  setWipe(false)
                  notify('已清空本机数据')
                }}
              >
                确认清空
              </button>
              <button type="button" onClick={() => setWipe(false)}>
                取消
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setWipe(true)}>
            清空本机数据
          </button>
        )}
      </section>
    </div>
  )
}
