import type { SVGAttributes } from 'react';
import { cn } from '@/lib/utils';

/** The company mark in its own colours, on a white tile in the dark theme. */
export default function AppLogoIcon({
    className,
    ...props
}: SVGAttributes<SVGElement>) {
    return (
        <span
            className={cn(
                'inline-block shrink-0 dark:rounded-md dark:bg-white dark:p-0.5',
                className,
            )}
        >
            <svg
                aria-hidden="true"
                {...props}
                className={cn(
                    'dark:rounded-md dark:bg-white dark:p-[6%]',
                    className,
                )}
                viewBox="66 62 1133 1153"
                xmlns="http://www.w3.org/2000/svg"
            >
                <path
                    fill="#2e3192"
                    d="M75 761 621 62 1185 768 1060 670 630 306 300 575Z"
                />
                <path fill="#ffde00" d="M66 795 300 572 630 293 1192 781Z" />
                <path
                    fill="#2e3192"
                    fillRule="evenodd"
                    d="M126 829H278C366 829 416 893 416 982S366 1135 278 1135H126V1123C155 1123 168 1116 168 1092V872C168 848 155 841 126 841ZM238 846V1100C238 1112 245 1117 262 1117C316 1117 340 1068 340 982C340 893 314 846 250 846ZM491 829H645V841C616 841 602 848 602 872V966H702V872C702 848 690 841 662 841V829H812V841C786 841 773 848 773 872V1092C773 1116 786 1123 812 1123V1135H662V1123C690 1123 702 1116 702 1092V988H602V1092C602 1116 616 1123 645 1123V1135H491V1123C519 1123 532 1116 532 1092V872C532 848 519 841 491 841ZM879 829H1030V841C1002 841 988 848 988 872V1100C988 1112 994 1116 1010 1116H1062C1098 1116 1118 1080 1131 1025H1143L1131 1135H879V1123C906 1123 919 1116 919 1092V872C919 848 906 841 879 841ZM66 1160H1199V1215H66Z"
                />
            </svg>
        </span>
    );
}
