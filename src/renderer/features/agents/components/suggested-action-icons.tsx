import type { LucideProps } from "lucide-react";
import { FlaskFilledIcon, GitHubIcon } from "../../../components/ui/icons";
import { LinearIcon } from "../../automations/_components";
import { SidebarSearchIcon } from "../../sidebar/sidebar-icons";

// Substitua o retorno da função pelo SVG desejado e mantenha {...props} no <svg>.
// Use currentColor no preenchimento ou traço para acompanhar a cor da interface.
export function ReviewProjectIcon(props: LucideProps) {
  return <SidebarSearchIcon {...props} />;
}

export function FixBugIcon(props: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M17 7.10352V7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7V7.10352C6.10751 7.35595 5.39947 8.04767 5.12422 8.93034L3.24152 8.28995C2.84937 8.15656 2.42334 8.36633 2.28995 8.75848C2.15656 9.15063 2.36633 9.57666 2.75848 9.71005L5 10.4725V13H2.75C2.33579 13 2 13.3358 2 13.75C2 14.1642 2.33579 14.5 2.75 14.5H5V15C5 15.5902 5.07304 16.1633 5.21058 16.7109C5.18325 16.7169 5.15596 16.7245 5.12884 16.7337L2.75848 17.54C2.36633 17.6733 2.15656 18.0994 2.28995 18.4915C2.42334 18.8837 2.84937 19.0934 3.24152 18.96L5.61188 18.1538C5.65135 18.1404 5.68896 18.124 5.72457 18.1049C6.76343 20.2006 8.82112 21.7016 11.25 21.9603V13.75C11.25 13.3358 11.5858 13 12 13C12.4142 13 12.75 13.3358 12.75 13.75V21.9603C15.1789 21.7016 17.2367 20.2005 18.2755 18.1048C18.3112 18.1239 18.3489 18.1403 18.3884 18.1538L20.7584 18.96C21.1506 19.0934 21.5766 18.8837 21.71 18.4916C21.8434 18.0994 21.6337 17.6734 21.2416 17.54L18.8716 16.7337C18.8443 16.7244 18.8169 16.7168 18.7894 16.7108C18.927 16.1633 19 15.5902 19 15V14.5H21.2504C21.6646 14.5 22.0004 14.1642 22.0004 13.75C22.0004 13.3358 21.6646 13 21.2504 13H19V10.4726L21.2416 9.71004C21.6337 9.57663 21.8434 9.15059 21.71 8.75845C21.5766 8.36631 21.1506 8.15656 20.7584 8.28996L18.8758 8.93043C18.6006 8.04772 17.8925 7.35595 17 7.10352ZM12 3.5C10.067 3.5 8.5 5.067 8.5 7H15.5C15.5 5.067 13.933 3.5 12 3.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AddTestsIcon(props: LucideProps) {
  return <FlaskFilledIcon {...props} />;
}

export function UpdateDependenciesIcon(props: LucideProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      {...props}
    >
      <path
        d="M2.375 8.17359C2.37501 7.7887 2.79167 7.54853 3.125 7.74097L11.002 12.2878C11.1567 12.3772 11.2519 12.5428 11.252 12.7214V21.8162C11.252 22.201 10.8353 22.4421 10.502 22.2498L3.75 18.3513C2.89916 17.8601 2.375 16.952 2.375 15.9695V8.17359Z"
        fill="currentColor"
      />
      <path
        d="M20.8789 7.74097C21.2122 7.54853 21.6289 7.7887 21.6289 8.17359V15.9695C21.6289 16.952 21.1048 17.8601 20.2539 18.3513L13.502 22.2498C13.1686 22.4421 12.752 22.201 12.752 21.8162V12.7214C12.752 12.5428 12.8473 12.3772 13.002 12.2878L16.6904 10.158V13.9255C16.6904 14.1446 16.6901 14.2544 16.7188 14.3259C16.7874 14.4973 16.9648 14.5993 17.1475 14.573C17.2238 14.562 17.3189 14.5069 17.5088 14.3972C17.685 14.2955 17.7736 14.2449 17.8457 14.1824C18.015 14.0356 18.1294 13.836 18.1719 13.616C18.1899 13.5222 18.1904 13.4202 18.1904 13.2166V9.29273L20.8789 7.74097Z"
        fill="currentColor"
      />
      <path
        d="M15.6895 9.00366L12.252 10.989C12.0973 11.0783 11.9067 11.0783 11.752 10.989L3.875 6.44214C3.54171 6.24972 3.5418 5.76843 3.875 5.57593L6.81348 3.87866L15.6895 9.00366Z"
        fill="currentColor"
      />
      <path
        d="M10.627 1.67749C11.4778 1.1863 12.5261 1.18626 13.377 1.67749L20.1279 5.57593C20.4612 5.7684 20.4612 6.24969 20.1279 6.44214L17.1895 8.13745L8.31348 3.01245L10.627 1.67749Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function ReviewPullRequestsIcon(props: LucideProps) {
  return <GitHubIcon {...props} />;
}

export function CreateLinearTaskIcon({
  className,
  "aria-hidden": ariaHidden,
}: LucideProps) {
  return (
    <span aria-hidden={ariaHidden} className={className}>
      <LinearIcon className="h-full w-full" />
    </span>
  );
}
