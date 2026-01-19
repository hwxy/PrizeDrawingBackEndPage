import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, message, Upload, Tag, Popconfirm } from 'antd';
import { PlusOutlined, UploadOutlined, DeleteOutlined, DownloadOutlined, TrophyOutlined } from '@ant-design/icons';
import { getParticipants, addParticipant, deleteParticipant, importParticipants, getParticipantWinning } from '../services/api';

function ParticipantManagement({ activityId, onUpdate }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [winningModalVisible, setWinningModalVisible] = useState(false);
  const [winningInfo, setWinningInfo] = useState(null);
  const [form] = Form.useForm();
  const [importData, setImportData] = useState('');

  useEffect(() => {
    loadData();
  }, [activityId, pagination.current]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getParticipants(activityId, {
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

  const handleAdd = () => {
    form.resetFields();
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await deleteParticipant(id);
      message.success('删除成功');
      loadData();
      onUpdate?.();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await addParticipant(activityId, values);
      message.success('添加成功');
      setModalVisible(false);
      loadData();
      onUpdate?.();
    } catch (error) {
      console.error('添加失败:', error);
    }
  };

  const handleImport = () => {
    setImportData('');
    setImportModalVisible(true);
  };

  const handleImportSubmit = async () => {
    try {
      const lines = importData.trim().split('\n');
      const participants = [];

      for (const line of lines) {
        const [name, phone, avatar] = line.split(',').map(s => s.trim());
        if (name && phone) {
          participants.push({ name, phone, avatar: avatar || '' });
        }
      }

      if (participants.length === 0) {
        message.error('没有有效数据');
        return;
      }

      const res = await importParticipants(activityId, { participants });
      message.success(`成功导入 ${res.data.data.imported} 人，失败 ${res.data.data.failed} 人`);
      setImportModalVisible(false);
      loadData();
      onUpdate?.();
    } catch (error) {
      console.error('导入失败:', error);
    }
  };

  const downloadTemplate = () => {
    const template = '姓名,手机号,头像路径\n张三,13800138000,/uploads/avatars/avatar1.png\n李四,13800138001,/uploads/avatars/avatar2.png';
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = '参与者导入模板.csv';
    link.click();
  };

  const handleViewWinning = async (record) => {
    try {
      const res = await getParticipantWinning(activityId, record.id);
      setWinningInfo(res.data.data);
      setWinningModalVisible(true);
    } catch (error) {
      console.error('查询中奖信息失败:', error);
      message.error('查询失败');
    }
  };

  const columns = [
    {
      title: '姓名',
      dataIndex: 'name',
      width: 120
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      width: 150
    },
    {
      title: '来源',
      dataIndex: 'source',
      width: 100,
      render: (source) => (
        <Tag color={source === 'scan' ? 'green' : 'blue'}>
          {source === 'scan' ? '扫码' : '导入'}
        </Tag>
      )
    },
    {
      title: '是否中奖',
      dataIndex: 'is_drawn',
      width: 100,
      render: (drawn) => (
        <Tag color={drawn ? 'red' : 'default'}>
          {drawn ? '已中奖' : '未中奖'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 180,
      render: (time) => new Date(time).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          {record.is_drawn && (
            <Button 
              type="link" 
              icon={<TrophyOutlined />}
              onClick={() => handleViewWinning(record)}
            >
              查看中奖
            </Button>
          )}
          {!record.is_drawn && (
            <Popconfirm
              title="确定删除？"
              onConfirm={() => handleDelete(record.id)}
            >
              <Button type="link" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加人员
        </Button>
        <Button icon={<UploadOutlined />} onClick={handleImport}>
          批量导入
        </Button>
        <Button icon={<DownloadOutlined />} onClick={downloadTemplate}>
          下载模板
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

      <Modal
        title="添加人员"
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="请输入姓名" />
          </Form.Item>

          <Form.Item
            name="phone"
            label="手机号"
            rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
            ]}
          >
            <Input placeholder="请输入手机号" />
          </Form.Item>

          <Form.Item name="avatar" label="头像路径">
            <Input placeholder="/uploads/avatars/avatar1.png" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="批量导入人员"
        open={importModalVisible}
        onOk={handleImportSubmit}
        onCancel={() => setImportModalVisible(false)}
        width={600}
      >
        <p>请按照格式输入，每行一个人员，格式：姓名,手机号,头像路径</p>
        <p style={{ color: '#999', fontSize: 12 }}>示例：张三,13800138000,/uploads/avatars/avatar1.png</p>
        <Input.TextArea
          rows={10}
          value={importData}
          onChange={(e) => setImportData(e.target.value)}
          placeholder="张三,13800138000,/uploads/avatars/avatar1.png&#10;李四,13800138001,/uploads/avatars/avatar2.png"
        />
      </Modal>

      <Modal
        title="中奖信息"
        open={winningModalVisible}
        onCancel={() => setWinningModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setWinningModalVisible(false)}>
            关闭
          </Button>
        ]}
      >
        {winningInfo && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 8 }}>
                🎉 恭喜中奖！
              </div>
              <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
                参与者：{winningInfo.participant.name}
              </div>
              <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
                手机号：{winningInfo.participant.phone}
              </div>
            </div>
            <div style={{ 
              padding: 16, 
              backgroundColor: '#fff7e6', 
              borderRadius: 8,
              border: '1px solid #ffd591'
            }}>
              <div style={{ fontSize: 18, fontWeight: 'bold', color: '#fa8c16', marginBottom: 8 }}>
                {winningInfo.prize.name}
              </div>
              <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
                奖品等级：{winningInfo.prize.level} 级
              </div>
              <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
                抽奖轮次：第 {winningInfo.round} 轮
              </div>
              <div style={{ fontSize: 14, color: '#666' }}>
                中奖时间：{new Date(winningInfo.draw_time).toLocaleString()}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default ParticipantManagement;
