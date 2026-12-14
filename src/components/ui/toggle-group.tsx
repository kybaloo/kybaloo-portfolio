import {ToggleGroup as ToggleGroupPrimitive} from '@base-ui/react/toggle-group';
import {clsx} from 'cn/lite';
import {Toggle} from './toggle';

function ToggleGroup({className, ...props}: ToggleGroupPrimitive.Props) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={clsx('flex flex-wrap gap-2 data-[orientation=vertical]:flex-col', className)}
      {...props}
    />
  );
}

function ToggleGroupItem(props: React.ComponentProps<typeof Toggle>) {
  return <Toggle data-slot="toggle-group-item" {...props} />;
}

export {ToggleGroup, ToggleGroupItem};
