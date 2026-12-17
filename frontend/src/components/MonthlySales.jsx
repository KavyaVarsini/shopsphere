import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from "chart.js";
import { Bar } from "react-chartjs-2";
import "../styles/monthlySales.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

const MonthlySales = ({ data }) => {
  const labels = data.map((d) => d.month);
  const values = data.map((d) => d.totalSales);
  const maxSales = values.length > 0 ? Math.max(...values) : 0;
  const peakEntry = maxSales > 0 ? data.find((d) => d.totalSales === maxSales) : null;

  const chartData = {
    labels,
    datasets: [
      {
        label: "Sales Revenue (₹)",
        data: values,
        backgroundColor: values.map((val) =>
          val > 0 && val === maxSales
            ? "rgba(245, 158, 11, 0.85)"
            : "rgba(99, 102, 241, 0.72)"
        ),
        borderColor: values.map((val) =>
          val > 0 && val === maxSales
            ? "rgba(251, 191, 36, 1)"
            : "rgba(129, 140, 248, 0.95)"
        ),
        borderWidth: 1.5,
        borderRadius: 6,
        hoverBackgroundColor: values.map((val) =>
          val > 0 && val === maxSales
            ? "rgba(251, 191, 36, 0.95)"
            : "rgba(99, 102, 241, 0.95)"
        ),
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: "rgba(17, 24, 39, 0.96)",
        titleColor: "#f8fafc",
        bodyColor: "#fbbf24",
        borderColor: "rgba(99, 102, 241, 0.45)",
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
        callbacks: {
          label: (context) => `Revenue: ₹ ${context.parsed.y.toLocaleString("en-IN")}`,
          title: (context) => `${context[0].label} Sales`
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: "#94a3b8",
          font: {
            size: 11,
            weight: "600"
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(148, 163, 184, 0.1)"
        },
        ticks: {
          color: "#94a3b8",
          font: {
            size: 11,
            weight: "500"
          },
          callback: (value) => `₹ ${value.toLocaleString("en-IN")}`,
          padding: 8
        }
      }
    },
    interaction: {
      intersect: false,
      mode: "index"
    },
    elements: {
      bar: {
        borderSkipped: false
      }
    }
  };

  return (
    <div className="monthly-sales-container">
      <div className="chart-legend-row">
        <div className="chart-legend">
          <div className="legend-color"></div>
          <span className="legend-text">Monthly Completed Revenue</span>
        </div>
        {peakEntry && (
          <span className="chart-peak-note">
            Peak: <strong>{peakEntry.month} (₹ {peakEntry.totalSales.toLocaleString("en-IN")})</strong>
          </span>
        )}
      </div>
      <div className="chart-wrapper">
        <Bar data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};

export default MonthlySales;
