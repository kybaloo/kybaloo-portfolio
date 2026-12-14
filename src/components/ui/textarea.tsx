import {clsx} from 'cn/lite';
import {ControlThreads, controlClassName} from './input';

function Textarea({className, ...props}: React.ComponentProps<'textarea'>) {
  return (
    <ControlThreads>
      <textarea
        data-slot="textarea"
        className={clsx(controlClassName, 'field-sizing-content min-h-37 resize-y', className)}
        {...props}
      />
    </ControlThreads>
  );
}

export {Textarea};
