'use client';

interface RangeMatrixProps {
  matrix: boolean[][];
  labels?: string[];
  className?: string;
}

const DEFAULT_LABELS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'];

export function RangeMatrix({
  matrix,
  labels = DEFAULT_LABELS,
  className = '',
}: RangeMatrixProps) {
  const getHandLabel = (row: number, col: number): string => {
    if (row === col) {
      // Pair
      return `${labels[row]}${labels[col]}`;
    } else if (col > row) {
      // Suited (above diagonal)
      return `${labels[row]}${labels[col]}s`;
    } else {
      // Offsuit (below diagonal)
      return `${labels[row]}${labels[col]}o`;
    }
  };

  const getCellClasses = (row: number, col: number, inRange: boolean): string => {
    const baseClasses = 'range-cell';
    const rangeClass = inRange ? 'in-range' : 'out-of-range';
    const typeClass = row === col ? 'pair' : col > row ? 'suited' : '';

    return `${baseClasses} ${rangeClass} ${typeClass}`;
  };

  return (
    <div className={`inline-block ${className}`}>
      {/* Header row */}
      <div className="flex">
        <div className="range-cell bg-transparent" />
        {labels.map((label, i) => (
          <div key={i} className="range-cell bg-gray-700 text-gray-300 font-bold">
            {label}
          </div>
        ))}
      </div>

      {/* Matrix rows */}
      {matrix.map((row, rowIndex) => (
        <div key={rowIndex} className="flex">
          <div className="range-cell bg-gray-700 text-gray-300 font-bold">
            {labels[rowIndex]}
          </div>
          {row.map((inRange, colIndex) => (
            <div
              key={colIndex}
              className={getCellClasses(rowIndex, colIndex, inRange)}
              title={getHandLabel(rowIndex, colIndex)}
            >
              {getHandLabel(rowIndex, colIndex)}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
