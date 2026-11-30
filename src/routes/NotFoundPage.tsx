import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="page notfound-page">
      <Result
        status="404"
        title="404"
        subTitle="这条路径不在当前课程地图里。可以返回课程首页，或用 Ctrl/Cmd+K 搜索模块与源码路径。"
        extra={
          <Link to="/">
            <Button type="primary">返回课程首页</Button>
          </Link>
        }
      />
    </div>
  );
}
