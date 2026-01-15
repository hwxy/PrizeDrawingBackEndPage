import React, { useState, useEffect } from 'react';
import { Table, Select, Button, Tag, Space } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { getRecords, exportRecords, getActivities } from '../services/api';

function Records() {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });

  useEffect(() => {
    loadActivities();
  }, []);

  useEffect(() => {
    loadData();
  }, [selectedActivity, pagination.current]);

  const loadActivities = async () => {
    try {
      const res = await getActivities({ limit: 100 });
      setActivities(res.data.data.list);
    } catch (error) {
      console.error('加载活动失败:', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getRecords({
        activityId: selectedActivity,
        page: pagination.current,
        limit: pagination.pageSize
      });
      setData(res.data.data.list);
      setPagination(prev => ({ ...prev, total: res.data.data.total }));
    } catch (error) {
      console.error('加载失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await exportRecords({ activityId: selectedActivity });
      const data = res.data.data;
      
      // 转换为 CSV
      const headers = Object.keys(data[0] || {});
      const csv = [
        headers.join(','),
        ...data.map(row => headers.map(h => row[h]).join(','))
      ].join('\n');

      // 下载
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `中奖记录_${new Date().getTime()}.csv`;
      link.click();
    } catch (error) {
      console.error('导出失败:', error);
    }
  };

  const columns = [
    {
      title: '活动名称',
      dataIndex: ['Activity', 'name'],
      width: 200
    },
    {
      title: '中奖人',
      dataIndex: ['participant', 'name'],
      width: 120
    },
    {
      title: '手机号',
      dataIndex: ['participant', 'phone'],
      width: 150
    },
    {
      title: '奖品',
      dataIndex: ['prize', 'name'],
      width: 200
    },
    {
      title: '来源',
      dataIndex: ['participant', 'source'],
      width: 100,
      render: (source) => (
        <Tag color={source === 'scan' ? 'green' : 'blue'}>
          {source === 'scan' ? '扫码' : '导入'}
        </Tag>
      )
    },
    {
      title: '轮次',
      dataIndex: 'round',
      width: 80
    },
    {
      title: '中奖时间',
      dataIndex: 'draw_time',
      width: 180,
      render: (time) => new Date(time).toLocaleString()
    }
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Select
          style={{ width: 200 }}
          placeholder="选择活动"
          allowClear
          value={selectedActivity}
          onChange={setSelectedActivity}
        >
          {activities.map(a => (
            <Select.Option key={a.id} value={a.id}>
              {a.name}
            </Select.Option>
          ))}
        </Select>
        <Button icon={<DownloadOutlined />} onClick={handleExport}>
          导出记录
        </Button>
      </Space>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          onChange: (page) => setPagination(prev => ({ ...prev, current: page }))
        }}
      />
    </div>
  );
}

export default Records;
