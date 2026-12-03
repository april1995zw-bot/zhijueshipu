import { useState, type CSSProperties, type FormEvent } from 'react'
import { monthGrid, shiftMonth } from '../domain/dates.ts'
import { policyForDay, withPolicySnapshot } from '../domain/days.ts'
import { entriesFromPreset, entriesOn, foodShares, presetFromEntries, rescaleEntry, sumEntries, type FoodShare } from '../domain/log.ts'
import { format1, macroCalories, macroRatios, netCarbs } from '../domain/nutrients.ts'
import { carbSignal, remainingNet } from '../domain/policy.ts'
import type { CarbSignal, MacroRatios } from '../domain/types.ts'
import { formatDay, formatMonth } from './format.ts'
import { newId } from './id.ts'
import { SIGNAL_LABEL } from './labels.ts'
import { useApp } from './context.tsx'
import { signalClass } from './widgets.tsx'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

function donutBackground(ratios: MacroRatios): string {
  const total = ratios.fat + ratios.protein + ratios.carb
  if (!(total > 0)) return 'var(--track)'
  const fat = ratios.fat * 360
  const protein = ratios.protein * 360
  return `conic-gradient(var(--fat) 0deg ${fat}deg, var(--pro) ${fat}deg ${fat + protein}deg, var(--carb) ${fat + protein}deg 360deg)`
}

function RatioDonut({ label, ratios, hole, unit, detail }: { label: string; ratios: MacroRatios; hole: string; unit?: string; detail: string }) {
  return (
    <figure className="donut-fig">
      <div className="ring donut" style={{ background: donutBackground(ratios) } as CSSProperties} role="img" aria-label={detail}>
        <div className="ring-hole">
          <p className="muted">{label}</p>
          {hole ? <p className="num donut-num">{hole}</p> : null}
          {unit ? <p className="muted">{unit}</p> : null}
        </div>
      </div>
      <figcaption className="legend">
        <p><span className="swatch seg-fat" />脂肪 {format1(ratios.fat * 100)}%</p>
        <p><span className="swatch seg-pro" />蛋白质 {format1(ratios.protein * 100)}%</p>
        <p><span className="swatch seg-carb" />净碳水 {format1(ratios.carb * 100)}%</p>
      </figcaption>
    </figure>
  )
}

function ShareList({ title, shares, fill }: { title: string; shares: readonly FoodShare[]; fill: string }) {
  return (
    <div>
      <h3>{title}</h3>
      {shares.length === 0 ? <p className="muted">这天没有{title}</p> : null}
      <ul>
        {shares.map((share) => (
          <li key={share.name} className="share">
            <div className="entry-top">
              <span className="grow wrap">{share.name}</span>
              <span className="num">{format1(share.grams)} g</span>
              <span className="num">{format1(share.share * 100)}%</span>
            </div>
            <span className="share-track">
              <span className={`share-fill ${fill}`} style={{ width: `${share.share * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TodayScreen() {
  const { state, today, route, go, notify, update, deleteEntry } = useApp()
  const [presetName, setPresetName] = useState('')
  const [presetError, setPresetError] = useState('')
  const day = entriesOn(state.entries, route.date)
  const profile = sumEntries(day)
  const ratios = macroRatios(profile)
  const net = netCarbs(profile)
  const policy = policyForDay(state.dayLogs, route.date, state.policy, today)
  const left = remainingNet(net, policy)
  const signal = carbSignal(net, policy.netCarbLimit)
  const tone = signalClass(signal)
  const turn =
    policy.netCarbLimit > 0 ? Math.max(0, Math.min(left / policy.netCarbLimit, 1)) * 360 : 0
  const targetRatios = { fat: policy.fatRatio, protein: policy.proteinRatio, carb: policy.carbRatio }
  const cells = monthGrid(route.date)
  const fatShares = foodShares(day, (profile) => profile.fat)
  const proteinShares = foodShares(day, (profile) => profile.protein)
  const carbShares = foodShares(day, netCarbs)

  function markFor(date: string): CarbSignal | null {
    const logged = entriesOn(state.entries, date)
    if (logged.length === 0) return null
    const dayPolicy = policyForDay(state.dayLogs, date, state.policy, today)
    return carbSignal(netCarbs(sumEntries(logged)), dayPolicy.netCarbLimit)
  }

  function savePreset(event: FormEvent) {
    event.preventDefault()
    const name = presetName.trim()
    if (!name) {
      setPresetError('先写一个名字。')
      return
    }
    if (entriesOn(state.entries, route.date).length === 0) {
      setPresetError('这天还没有记录，不能存成套餐。')
      return
    }
    update((current) => ({
      ...current,
      presets: [...current.presets, presetFromEntries(newId(), name, entriesOn(current.entries, route.date))],
    }))
    setPresetName('')
    setPresetError('')
    notify('已存成套餐')
  }

  function logPreset(id: string) {
    update((current) => {
      const preset = current.presets.find((item) => item.id === id)
      if (!preset) return current
      const additions = entriesFromPreset(
        preset,
        route.date,
        preset.items.map(() => newId()),
      )
      return withPolicySnapshot({ ...current, entries: [...current.entries, ...additions] }, route.date, today)
    })
    notify(`已记到${formatDay(route.date)}`)
  }

  return (
    <div className="stack">
      <header className="page-head">
        <h1>{route.date === today ? '今日' : formatDay(route.date)}</h1>
      </header>

      <section className="stack" aria-label="日历">
        <div className="date-row">
          <button type="button" onClick={() => go({ date: shiftMonth(route.date, -1) }, 'push')}>
            上个月
          </button>
          <h2 className="month-title">{formatMonth(route.date)}</h2>
          <button type="button" onClick={() => go({ date: shiftMonth(route.date, 1) }, 'push')}>
            下个月
          </button>
        </div>
        <div className="cal">
          {WEEKDAYS.map((dayName) => (
            <span key={dayName} className="cal-weekday">{dayName}</span>
          ))}
          {cells.map((date, index) => {
            if (!date) return <span key={`empty-${index}`} />
            const mark = markFor(date)
            return (
              <button
                key={date}
                type="button"
                aria-pressed={date === route.date}
                aria-current={date === today ? 'date' : undefined}
                aria-label={`${formatDay(date)}${mark ? `，${SIGNAL_LABEL[mark]}` : '，没有记录'}`}
                onClick={() => go({ date }, 'replace')}
              >
                <span>{Number(date.slice(8))}</span>
                <span className={mark ? `cal-dot ${signalClass(mark)}` : 'cal-dot'} />
              </button>
            )
          })}
        </div>
        <p className="muted">点的颜色是这天的净碳水：还够、接近、超出。没有点就是还没记。</p>
        {route.date !== today ? (
          <button type="button" onClick={() => go({ date: today }, 'push')}>
            回到今天
          </button>
        ) : null}
      </section>

      <section className="stack">
        <h2 className="sr">净碳水</h2>
        <button type="button" className="pill" onClick={() => go({ tab: 'me', screen: { kind: 'main' } }, 'push')}>
          {route.date === today ? policy.name : `这天按${policy.name}`}
        </button>
        <div
          className={`ring ${tone}`}
          style={{ '--turn': `${turn}deg` } as CSSProperties}
          role="img"
          aria-label={`已吃 ${format1(net)} 克，上限 ${format1(policy.netCarbLimit)} 克，${SIGNAL_LABEL[signal]}`}
        >
          <div className="ring-hole">
            <p className="muted">{left >= 0 ? '还可以吃' : '超出了'}</p>
            <p className={`hero-num ${tone}`}>{format1(Math.abs(left))}</p>
            <p className="muted">克净碳水</p>
          </div>
        </div>
        <p className="num">
          已吃 {format1(net)} / {format1(policy.netCarbLimit)} g
          <span className={tone}> {SIGNAL_LABEL[signal]}</span>
        </p>
      </section>

      <section className="section stack">
        <h2>这一天的构成</h2>
        <div className="pair">
          <RatioDonut
            label="实际"
            ratios={ratios}
            hole={format1(macroCalories(profile))}
            unit="kcal"
            detail={`实际摄入 ${format1(macroCalories(profile))} 千卡，脂肪 ${format1(ratios.fat * 100)}%，蛋白质 ${format1(ratios.protein * 100)}%，净碳水 ${format1(ratios.carb * 100)}%`}
          />
          <RatioDonut
            label="目标"
            ratios={targetRatios}
            hole=""
            detail={`目标比例，脂肪 ${format1(policy.fatRatio * 100)}%，蛋白质 ${format1(policy.proteinRatio * 100)}%，碳水 ${format1(policy.carbRatio * 100)}%`}
          />
        </div>
        <p className="muted">环里的百分比按热量算。下面的百分比按克重算，同一食物记了多次会加在一起。</p>
        {day.length === 0 ? <p>记下吃的东西之后，这里会列出每种营养素来自哪些食物。</p> : null}
        {day.length > 0 ? (
          <>
            <ShareList title="净碳水" shares={carbShares} fill="seg-carb" />
            <ShareList title="蛋白质" shares={proteinShares} fill="seg-pro" />
            <ShareList title="脂肪" shares={fatShares} fill="seg-fat" />
          </>
        ) : null}
      </section>

      <section className="section stack">
        <h2>今天吃了</h2>
        {day.length === 0 ? (
          <p>还没有记录。去食谱里点「我吃了这道菜」，或记一笔食材。</p>
        ) : (
          <ul className="stack">
            {day.map((entry) => {
              const step = entry.unit === 'g' ? 10 : 0.5
              const nextDown = entry.quantity - step
              return (
                <li key={entry.id} className="entry">
                  <div className="entry-top">
                    <p className="grow wrap">{entry.name}</p>
                    <p className="num">{entry.amountLabel}</p>
                  </div>
                  <p className="muted num">净碳 {format1(netCarbs(entry.nutrients))} g</p>
                  <div className="actions">
                    <button
                      type="button"
                      aria-label={entry.unit === 'g' ? '减少 10 克' : '减少 0.5 份'}
                      disabled={nextDown <= 0}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          entries: current.entries.map((item) =>
                            item.id === entry.id ? rescaleEntry(item, item.quantity - step) : item,
                          ),
                        }))
                      }
                    >
                      {entry.unit === 'g' ? '−10' : '−0.5'}
                    </button>
                    <button
                      type="button"
                      aria-label={entry.unit === 'g' ? '增加 10 克' : '增加 0.5 份'}
                      onClick={() =>
                        update((current) => ({
                          ...current,
                          entries: current.entries.map((item) =>
                            item.id === entry.id ? rescaleEntry(item, item.quantity + step) : item,
                          ),
                        }))
                      }
                    >
                      {entry.unit === 'g' ? '+10' : '+0.5'}
                    </button>
                    <button type="button" onClick={() => deleteEntry(entry)}>
                      删除
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        <button type="button" onClick={() => go({ screen: { kind: 'log-food', foodId: null }, q: '', light: '' }, 'push')}>
          记一笔食材
        </button>
      </section>

      <section className="section stack">
        <h2>套餐</h2>
        <form className="stack" onSubmit={savePreset}>
          <div className="field">
            <label htmlFor="preset-name">把这天存成套餐</label>
            <input
              id="preset-name"
              name="preset-name"
              autoComplete="off"
              spellCheck={false}
              placeholder="例如 工作日早餐…"
              value={presetName}
              onChange={(event) => setPresetName(event.target.value)}
            />
          </div>
          {presetError ? <p className="error">{presetError}</p> : null}
          <button type="submit">保存套餐</button>
        </form>
        {state.presets.length === 0 ? <p className="muted">还没有套餐。</p> : null}
        <ul>
          {state.presets.map((preset) => (
            <li key={preset.id} className="entry">
              <div className="entry-top">
                <p className="grow wrap">{preset.name}</p>
                <button type="button" onClick={() => logPreset(preset.id)}>
                  记入这天
                </button>
              </div>
              <p className="muted">{preset.items.length} 项</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
