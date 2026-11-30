import {
    ArrowUpDown,
    Baby,
    Bath,
    BedDouble,
    Briefcase,
    Building2,
    Calculator,
    Camera,
    Car,
    ChartLine,
    Compass,
    Dumbbell,
    FileText,
    Flame,
    Gem,
    Hammer,
    Handshake,
    House,
    KeyRound,
    Landmark,
    Lock,
    MapPin,
    Mountain,
    PaintRoller,
    PawPrint,
    Phone,
    Ruler,
    ShieldCheck,
    Snowflake,
    Sofa,
    Sparkles,
    Sun,
    Trees,
    Users,
    UtensilsCrossed,
    Waves,
    Wifi,
    Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** Curated icon set; keys mirror App\Cms\Icons::OPTIONS. */
const icons: Record<string, LucideIcon> = {
    home: House,
    building: Building2,
    key: KeyRound,
    landmark: Landmark,
    hammer: Hammer,
    ruler: Ruler,
    paint: PaintRoller,
    handshake: Handshake,
    briefcase: Briefcase,
    chart: ChartLine,
    shield: ShieldCheck,
    sparkles: Sparkles,
    trees: Trees,
    waves: Waves,
    dumbbell: Dumbbell,
    car: Car,
    wifi: Wifi,
    snowflake: Snowflake,
    flame: Flame,
    sun: Sun,
    camera: Camera,
    baby: Baby,
    paw: PawPrint,
    utensils: UtensilsCrossed,
    sofa: Sofa,
    bath: Bath,
    bed: BedDouble,
    elevator: ArrowUpDown,
    zap: Zap,
    mountain: Mountain,
    map: MapPin,
    compass: Compass,
    file: FileText,
    calculator: Calculator,
    gem: Gem,
    users: Users,
    lock: Lock,
    phone: Phone,
};

export function CmsIcon({
    name,
    className,
}: {
    name: string | null | undefined;
    className?: string;
}) {
    const Component = (name && icons[name]) || Sparkles;

    return (
        <Component className={className} aria-hidden="true" strokeWidth={1.4} />
    );
}
