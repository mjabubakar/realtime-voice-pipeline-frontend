import type { JSX } from "react";

interface IProps {
  title: string;
  value: string | JSX.Element;
}

const StatsCard = (props: IProps) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <p className="text-xs text-gray-500 uppercase font-semibold">
        {props.title}
      </p>
      {typeof props.value === "string" ? (
        <p className="text-2xl font-bold text-gray-900 mt-2">{props.value}</p>
      ) : (
        props.value
      )}
    </div>
  );
};

export default StatsCard;
