import { icons } from "lucide-react";

interface IProps {
  onClick: () => void;
  isActive: boolean;
  lucideIconName: keyof typeof icons;
  label: string;
}

const Tabs = (props: IProps) => {
  const LucideIcon = icons[props.lucideIconName];

  return (
    <button
      onClick={props.onClick}
      className={`flex-1 py-4 px-6 text-center font-semibold transition-colors flex items-center justify-center gap-2 ${
        props.isActive
          ? "text-purple-600 border-b-2 border-purple-600 bg-purple-50"
          : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
      }`}
    >
      <LucideIcon className="w-5 h-5" />
      {props.label}
    </button>
  );
};

export default Tabs;
