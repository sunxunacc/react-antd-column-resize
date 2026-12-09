import React, { memo, useEffect, useRef, useState } from 'react';
import type { ResizeCallbackData } from 'react-resizable';
import useMergedState from './hooks/useMergedState';
import { ResizableHeaderCellProps } from './types';
import { Resizable } from 'react-resizable';
import 'react-resizable/css/styles.css';
import './style/global.css';
import './style/index.css';


const ResizableHeaderCell = (props: ResizableHeaderCellProps): JSX.Element => {
  const {
    width,
    minWidth,
    maxWidth,
    cellKey,
    onResize: onResizeCallback,
    children,
    onClick,
    rowSpan,
    style,
    colSpan,
    title,
    scope,
    className,
    ...restProps
  } = props as ResizableHeaderCellProps;

  // 先使用useMergedState
  const [interWidth, setInterWidth] = useMergedState(width);
  const [isResizing, setIsResizing] = useState(false);
  // 拉伸补偿偏移：容器宽大于列宽总和时（如 fill 表格带 min-width:100%），浏览器会按比例拉伸列，
  // 实际 th 边界大于声明宽，按下瞬间把手会从真实边界跳到声明宽位置（向左偏移）。
  // 拖拽基准与增量链路（interWidth、Resizable 的 props.width + 逐事件 dx 递推）一律不动，
  // 仅在拖拽期间把纯装饰的竖线元素平移「实测宽 - 声明宽」差值对齐真实边界；
  // 平移 box/handle 本身会干扰 Resizable 每事件读 handle rect 的基准，不可采用。
  // 未发生拉伸时偏移为 0，对现有行为零影响。
  const thRef = useRef<HTMLTableCellElement>(null);
  const resizeOffsetRef = useRef(0);

  useEffect(() => {
    setInterWidth(width);
  }, [width]);

  if (!interWidth || Number.isNaN(Number(width))) {
    delete style?.width;
    return (
      <th
        {...restProps}
        onClick={onClick}
        rowSpan={rowSpan}
        colSpan={colSpan}
        className={className}
        style={{
          ...style,
          minWidth,
        }}
      >
        <span title={title}>{children}</span>
      </th>
    );
  }

  const toggleColumnResizeStyles = (active: boolean) => {
    try {
      const bodyStyle = document.body?.style;
      const htmlStyle = document.documentElement?.style;

      if (bodyStyle && htmlStyle) {
        bodyStyle.userSelect = active ? 'none' : '';
        bodyStyle.pointerEvents = active ? 'none' : '';
        htmlStyle.cursor = active ? 'col-resize' : '';
      }
    } catch (error) {
      console.error(
        'An error occurred while toggling column resize styles:',
        error,
      );
    }
  };
  const diffWidth = (width: number): number => {
    let viceWidth = width;
    if (viceWidth >= maxWidth) viceWidth = maxWidth;
    if (viceWidth <= minWidth) viceWidth = minWidth;
    return viceWidth;
  }

  const onResizeStart = (_: any, data: ResizeCallbackData) => {
    const startWidth = diffWidth(data?.size?.width);
    // 把手起点对齐真实列边界：差值仅用于拖拽期间平移竖线，不参与宽度递推
    const measured =
      thRef.current?.getBoundingClientRect().width ?? startWidth;
    resizeOffsetRef.current = measured - startWidth;
    toggleColumnResizeStyles(true);
    setIsResizing(true);
    setInterWidth(startWidth);
  };

  const onResize = (_: any, data: ResizeCallbackData) => {
    const nowWidth = diffWidth(data?.size?.width);
    setInterWidth(nowWidth);
  };

  const onResizeStop = () => {
    toggleColumnResizeStyles(false);
    setIsResizing(false);
    resizeOffsetRef.current = 0;
    if (interWidth === width) return;
    const nowWidth = diffWidth(interWidth);
    nowWidth !== interWidth && setInterWidth(nowWidth);
    onResizeCallback?.(cellKey, nowWidth);
  };

  return (
    <th
      ref={thRef}
      scope={scope}
      colSpan={colSpan}
      rowSpan={rowSpan}
      onClick={onClick}
      className={`resizable-container ${className}`}
      style={{
        ...style,
        overflow: 'unset',
      }}
    >
      <Resizable
        width={interWidth}
        height={0}
        className="resizable-box"
        minConstraints={[minWidth, 50]}
        maxConstraints={[maxWidth, 50]}
        handle={
          <div className="resizable-handler" >
            <div
              className="resizable-line"
              style={
                isResizing && resizeOffsetRef.current
                  ? { transform: `translateX(${resizeOffsetRef.current}px)` }
                  : undefined
              }
            />
          </div>
        }
        draggableOpts={{ enableUserSelectHack: false }}
        onResize={onResize}
        onResizeStart={onResizeStart}
        onResizeStop={onResizeStop}
      >
        <div
          style={{
            height: '100%',
            width: isResizing ? interWidth : '100%',
            minWidth: `${interWidth} !important`
          }}
        ></div>
      </Resizable>
      <div {...restProps} className="resizable-title">
        {children}
      </div>
    </th>
  );
};

export default memo(ResizableHeaderCell);


