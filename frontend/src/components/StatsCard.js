import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function StatsCard({ title, value, icon, trend, trendValue, color = 'blue', subtitle }) {
  const colorClasses = {
    blue: 'from-blue-500/10 to-blue-600/5 border-blue-200/50 text-blue-600',
    green: 'from-green-500/10 to-green-600/5 border-green-200/50 text-green-600',
    purple: 'from-purple-500/10 to-purple-600/5 border-purple-200/50 text-purple-600',
    orange: 'from-orange-500/10 to-orange-600/5 border-orange-200/50 text-orange-600',
    pink: 'from-pink-500/10 to-pink-600/5 border-pink-200/50 text-pink-600',
    teal: 'from-teal-500/10 to-teal-600/5 border-teal-200/50 text-teal-600',
  };

  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-400';
  };

  return (
    <Card className={`relative overflow-hidden border transition-all duration-300 hover:shadow-soft-lg hover:-translate-y-1 bg-gradient-to-br ${colorClasses[color]}`}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="space-y-1">
              <h3 className="text-3xl font-bold tracking-tight">{value}</h3>
              {subtitle && (
                <p className="text-xs text-muted-foreground">{subtitle}</p>
              )}
            </div>
            {trendValue && (
              <div className={`flex items-center gap-1 text-sm font-medium ${getTrendColor()}`}>
                {getTrendIcon()}
                <span>{trendValue}</span>
              </div>
            )}
          </div>
          {icon && (
            <div className="text-4xl opacity-80">{icon}</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
