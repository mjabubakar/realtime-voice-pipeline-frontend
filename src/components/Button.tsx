import { icons } from "lucide-react";
import type { JSX } from "react";

interface IProps {
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  disabled: boolean;
  className: string;
  label: string;
  lucideIconName?: keyof typeof icons;
  lucideIcon?: JSX.Element;
}

const Button = (props: IProps) => {
  const LucideIcon = props.lucideIconName && icons[props.lucideIconName];
  return (
    <button
      onClick={props.onClick}
      disabled={props.disabled}
      className={
        "px-4 py-2 text-white rounded-lg disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors" +
        " " +
        props.className
      }
    >
      {LucideIcon && <LucideIcon className="w-5 h-5" />}
      {props.lucideIcon && props.lucideIcon}
      {props.label}
    </button>
  );
};

export default Button;
