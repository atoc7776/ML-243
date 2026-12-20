import React from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Globe,
  Leaf,
  Megaphone,
  Package,
  TrendingUp,
  Truck,
} from 'lucide-react';

interface DisciplineIconProps {
  name: string;
  className?: string;
}

export const DisciplineIcon: React.FC<DisciplineIconProps> = ({
  name,
  className = 'w-4 h-4',
}) => {
  switch (name) {
    case 'BarChart3':
      return <BarChart3 className={className} />;
    case 'Truck':
      return <Truck className={className} />;
    case 'Megaphone':
      return <Megaphone className={className} />;
    case 'Leaf':
      return <Leaf className={className} />;
    case 'Award':
      return <Award className={className} />;
    case 'BookOpen':
      return <BookOpen className={className} />;
    case 'Package':
      return <Package className={className} />;
    case 'Globe':
      return <Globe className={className} />;
    case 'TrendingUp':
      return <TrendingUp className={className} />;
    default:
      return <BookOpen className={className} />;
  }
};
