import {
  Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, Tooltip, XAxis, YAxis,
} from 'recharts';
// Gráficas de los reportes Madeyso: verde de la marca con contraste suficiente sobre blanco
const CHART_COLOR = '#00733e';

const AXIS_TICK = { fontSize: 12, fill: '#434a46', fontFamily: "'Public Sans', system-ui, sans-serif" };
const AXIS_LINE = { stroke: '#aab5ae' };
const GRID = '#e7ece8';
const TOOLTIP_STYLE = {
  background: 'white',
  border: '1px solid #d3dad5',
  borderRadius: 4,
  boxShadow: '0 2px 8px rgba(11,61,44,0.10)',
  fontSize: 12,
};

const margins = { top: 20, right: 8, bottom: 0, left: 8 };

// ResponsiveContainer entrega el tamaño por props a su hijo directo; hay que reenviarlo al gráfico

// Columnas con el valor sobre cada una: el eje vertical sobra
export function ColumnChart({ data, xKey = 'day', name, width, height }) {
  return (
    <BarChart width={width} height={height} data={data} margin={margins}>
      <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} interval={0} />
      <Tooltip cursor={{ fill: '#f2f7f4' }} contentStyle={TOOLTIP_STYLE} />
      <Bar dataKey="count" name={name} fill={CHART_COLOR} maxBarSize={24} radius={[2, 2, 0, 0]} isAnimationActive={false}>
        <LabelList dataKey="count" position="top" style={{ fontSize: 12, fontWeight: 600, fill: '#231f20' }} />
      </Bar>
    </BarChart>
  );
}

export function TrendChart({ data, xKey = 'day', name, width, height }) {
  return (
    <LineChart width={width} height={height} data={data} margin={{ ...margins, top: 10 }}>
      <CartesianGrid vertical={false} stroke={GRID} />
      <XAxis dataKey={xKey} tick={AXIS_TICK} axisLine={AXIS_LINE} tickLine={false} />
      <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={28} allowDecimals={false} />
      <Tooltip contentStyle={TOOLTIP_STYLE} />
      <Line
        type="monotone"
        dataKey="count"
        name={name}
        stroke={CHART_COLOR}
        strokeWidth={2}
        dot={{ r: 4, fill: CHART_COLOR, stroke: 'white', strokeWidth: 2 }}
        activeDot={{ r: 5, stroke: 'white', strokeWidth: 2 }}
        isAnimationActive={false}
      />
    </LineChart>
  );
}
