import React from 'react';
import { BucketDatum } from '@memory-box/core';

export const TrendBarChart: React.FC<{ data: BucketDatum[]; height?: number }> = ({
  data,
  height = 132,
}) => {
  if (data.length === 0) {
    return (
      <div style={{ textAlign: 'center', color: 'var(--ink-3)', fontSize: 12, padding: '26px 0' }}>
        该时段暂无采购趋势数据
      </div>
    );
  }
  const maxVal = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: data.length > 10 ? 4 : 8,
        height,
        paddingTop: 18,
      }}
    >
      {data.map((d) => {
        const pct = d.amount > 0 ? Math.max(8, (d.amount / maxVal) * 100) : 2;
        return (
          <div
            key={d.key}
            style={{
              flex: 1,
              minWidth: 0,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 4,
            }}
          >
            {d.amount > 0 && data.length <= 8 && (
              <span className="num" style={{ fontSize: 10, color: 'var(--ink-2)', fontWeight: 600 }}>
                {Math.round(d.amount)}
              </span>
            )}
            <div
              title={`${d.label}: ¥${d.amount.toFixed(2)}（${d.count}笔）`}
              style={{
                width: '100%',
                maxWidth: 28,
                height: `${pct * 0.72}%`,
                borderRadius: '6px 6px 3px 3px',
                background:
                  d.amount > 0
                    ? 'linear-gradient(180deg, var(--primary) 0%, var(--primary-dark) 100%)'
                    : 'var(--bg-deep)',
                transition: 'height 0.25s ease',
              }}
            />
            <span
              className="num"
              style={{
                fontSize: data.length > 10 ? 9 : 11,
                color: 'var(--ink-3)',
                whiteSpace: 'nowrap',
              }}
            >
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const DonutChart: React.FC<{ data: BucketDatum[]; size?: number; centerLabel?: string; centerValue?: string }> = ({
  data,
  size = 112,
  centerLabel,
  centerValue,
}) => {
  const positive = data.filter((d) => d.amount > 0);
  const total = positive.reduce((s, d) => s + d.amount, 0) || 1;
  const radius = 40;
  const circ = 2 * Math.PI * radius;

  let offsetAcc = 0;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ flexShrink: 0 }}>
      <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--bg-deep)" strokeWidth="14" />
      {positive.map((d) => {
        const dash = (d.amount / total) * circ;
        const el = (
          <circle
            key={d.key}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={d.color || 'var(--primary)'}
            strokeWidth="14"
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeDashoffset={-offsetAcc}
            transform="rotate(-90 50 50)"
          />
        );
        offsetAcc += dash;
        return el;
      })}
      {centerValue && (
        <>
          <text
            x="50"
            y="48"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="13"
            fontWeight="700"
          >
            {centerValue}
          </text>
          {centerLabel && (
            <text
              x="50"
              y="62"
              textAnchor="middle"
              fill="var(--ink-3)"
              fontSize="8.5"
            >
              {centerLabel}
            </text>
          )}
        </>
      )}
    </svg>
  );
};

export const BreakdownBarList: React.FC<{ data: BucketDatum[]; maxItems?: number }> = ({
  data,
  maxItems = 6,
}) => {
  const list = data.slice(0, maxItems);
  if (list.length === 0) {
    return (
      <div style={{ color: 'var(--ink-3)', fontSize: 12, padding: '8px 0' }}>暂无数据</div>
    );
  }
  const maxVal = Math.max(...list.map((d) => d.amount), 1);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      {list.map((d) => (
        <div key={d.key}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
              marginBottom: 4,
              gap: 8,
            }}
          >
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: d.color || 'var(--primary)',
                  flexShrink: 0,
                }}
              />
              {d.label}
            </span>
            <span className="num" style={{ color: 'var(--ink-2)', fontWeight: 600, flexShrink: 0 }}>
              ¥{d.amount.toFixed(2)} · {d.percent ?? 0}%
            </span>
          </div>
          <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-deep)', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${Math.max(4, (d.amount / maxVal) * 100)}%`,
                borderRadius: 999,
                background: d.color || 'var(--primary)',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
