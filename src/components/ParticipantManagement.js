import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, message, Upload, Tag, Popconfirm } from 'antd';
import { PlusOutlined, UploadOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons';
import { getParticipants, addParticipant, deleteParticipant, importParticipants } from '../services/api';

function ParticipantManagement({ activityId, onUpdate }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [modalVisible, setModalVisible] = useState(false);
  const [importModalVisible, setImportModalVisible] = useState(false);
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
      width: 100,
      render: (_, record) => (
        !record.is_drawn && (
          <Popconfirm
            title="确定删除？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        )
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
    </div>
  );
}

export default ParticipantManagement;
