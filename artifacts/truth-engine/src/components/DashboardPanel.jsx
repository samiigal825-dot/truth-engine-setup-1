// src/components/DashboardPanel.jsx
import React from 'react';
import { useEngine } from '../contexts/EngineContext';
import ReactECharts from 'echarts-for-react';
import { BarChart2, Shield, Sliders, Inbox } from 'lucide-react';

export default function DashboardPanel() {
  const { history, savedItems, dailyUsage, settings } = useEngine();

  // 1. Gather Analytics Data
  const cachedHistory = history.map(item => {
    try {
      const data = localStorage.getItem(`te_res_${item.id}`);
      return data ? JSON.parse(data) : null;
    } catch (_) {
      return null;
    }
  }).filter(Boolean);

  const avgConfidence = cachedHistory.length > 0
    ? Math.round(cachedHistory.reduce((sum, h) => sum + (h.confidenceScore || 0), 0) / cachedHistory.length)
    : 0;

  // Domain types count for pie chart
  const sourceTypes = {};
  cachedHistory.forEach(item => {
    (item.sources || []).forEach(source => {
      const type = source.type || 'General Web';
      sourceTypes[type] = (sourceTypes[type] || 0) + 1;
    });
  });

  const pieChartData = Object.entries(sourceTypes).map(([name, value]) => ({ name, value }));

  // Daily searches histogram data
  const dayBuckets = {};
  history.forEach(item => {
    if (item.timestamp) {
      const dayStr = new Date(item.timestamp).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      dayBuckets[dayStr] = (dayBuckets[dayStr] || 0) + 1;
    }
  });

  const histogramX = Object.keys(dayBuckets).reverse().slice(-7);
  const histogramY = Object.values(dayBuckets).reverse().slice(-7);

  const isEmpty = history.length === 0;

  // ECharts theme color matching
  const isDark = settings.theme === 'dark';
  const textColor = isDark ? '#a1a1aa' : '#475569';
  const titleColor = isDark ? '#f4f4f5' : '#0f172a';
  const axisColor = isDark ? '#3f3f46' : '#cbd5e1';
  const gridBorderColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15, 23, 42, 0.08)';
  const barColor = isDark ? '#818cf8' : '#4f46e5';
  const pieColors = isDark 
    ? ['#34d399', '#818cf8', '#fbbf24', '#f87171', '#a78bfa']
    : ['#10b981', '#4f46e5', '#d97706', '#dc2626', '#8b5cf6'];
  const tooltipBg = isDark ? '#18181b' : '#ffffff';
  const tooltipBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15, 23, 42, 0.08)';

  // Configurations
  const usageChartOption = {
    title: { text: 'Queries (Last 7 Days)', textStyle: { color: titleColor, fontSize: 13, fontFamily: 'Plus Jakarta Sans', fontWeight: 'bold' } },
    tooltip: { trigger: 'axis', backgroundColor: tooltipBg, borderColor: tooltipBorder, textStyle: { color: titleColor } },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true, show: true, borderColor: gridBorderColor, borderWidth: 0 },
    xAxis: { 
      type: 'category', 
      data: histogramX.length > 0 ? histogramX : ['Today'], 
      axisLabel: { color: textColor }, 
      axisLine: { lineStyle: { color: axisColor } },
      axisTick: { show: false }
    },
    yAxis: { 
      type: 'value', 
      axisLabel: { color: textColor }, 
      axisLine: { show: false },
      splitLine: { lineStyle: { color: gridBorderColor } } 
    },
    series: [{
      data: histogramY.length > 0 ? histogramY : [dailyUsage.count],
      type: 'bar',
      color: barColor,
      barWidth: '40%',
      itemStyle: { borderRadius: [4, 4, 0, 0] }
    }]
  };

  const sourcesPieOption = {
    title: { text: 'Source Verification Categories', textStyle: { color: titleColor, fontSize: 13, fontFamily: 'Plus Jakarta Sans', fontWeight: 'bold' } },
    tooltip: { trigger: 'item', backgroundColor: tooltipBg, borderColor: tooltipBorder, textStyle: { color: titleColor } },
    legend: { bottom: '0', textStyle: { color: textColor }, itemGap: 12 },
    series: [{
      name: 'Source Types',
      type: 'pie',
      radius: ['45%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 8, borderColor: isDark ? '#18181b' : '#ffffff', borderWidth: 2 },
      label: { show: false },
      data: pieChartData.length > 0 ? pieChartData : [{ name: 'No data', value: 1 }],
      color: pieChartData.length > 0 ? pieColors : [isDark ? '#27272a' : '#e2e8f0']
    }]
  };

  if (isEmpty) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
        {/* KPI Stats Row */}
        <div className="stat-card-row">
          <div className="stat-card card">
            <div>
              <span className="stat-label">Queries Made Today</span>
              <div className="stat-value">{dailyUsage.count}</div>
            </div>
            <BarChart2 size={24} style={{ color: 'var(--accent)' }} />
          </div>
          <div className="stat-card card">
            <div>
              <span className="stat-label">Total Saved Reports</span>
              <div className="stat-value">{savedItems.length}</div>
            </div>
            <Sliders size={24} style={{ color: 'var(--success)' }} />
          </div>
          <div className="stat-card card">
            <div>
              <span className="stat-label">Avg Verification Confidence</span>
              <div className="stat-value">0%</div>
            </div>
            <Shield size={24} style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>

        {/* Beautiful Empty State */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '320px', padding: '3rem', textAlign: 'center', gap: '1rem' }}>
          <div style={{ width: '4rem', height: '4rem', borderRadius: '50%', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', marginBottom: '0.5rem' }}>
            <Inbox size={32} />
          </div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--text-primary)', fontFamily: 'Plus Jakarta Sans' }}>No search analytics yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '420px', lineHeight: '1.5' }}>
            Your query volume history, verified source distributions, and average confidence scores will appear here reactively once you start searching the web.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* KPI Stats Row */}
      <div className="stat-card-row">
        <div className="stat-card card">
          <div>
            <span className="stat-label">Queries Made Today</span>
            <div className="stat-value">{dailyUsage.count}</div>
          </div>
          <BarChart2 size={24} style={{ color: 'var(--accent)' }} />
        </div>
        <div className="stat-card card">
          <div>
            <span className="stat-label">Total Saved Reports</span>
            <div className="stat-value">{savedItems.length}</div>
          </div>
          <Sliders size={24} style={{ color: 'var(--success)' }} />
        </div>
        <div className="stat-card card">
          <div>
            <span className="stat-label">Avg Verification Confidence</span>
            <div className="stat-value">{avgConfidence}%</div>
          </div>
          <Shield size={24} style={{ color: avgConfidence > 75 ? 'var(--success)' : 'var(--warning)' }} />
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="dashboard-grid">
        <div className="card" style={{ height: '320px', padding: '1.25rem' }}>
          <ReactECharts option={usageChartOption} style={{ height: '100%' }} />
        </div>
        <div className="card" style={{ height: '320px', padding: '1.25rem' }}>
          <ReactECharts option={sourcesPieOption} style={{ height: '100%' }} />
        </div>
      </div>
    </div>
  );
}
