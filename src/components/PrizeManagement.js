import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, Form, Input, InputNumber, message, Popconfirm, Upload, Image } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { getPrizes, createPrize, updatePrize, deletePrize, uploadPrizeImage } from '../services/api';

function PrizeManagement({ activityId, onUpdate, isNew }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    if (!isNew) {
      loadData();
    }
  }, [activityId, isNew]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getPrizes(activityId);
      setData(res.data.data);
    } catch (error) {
      console.error('加载失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setImageUrl('');
    form.resetFields();
    // 新建模式下设置默认值
    if (isNew) {
      form.setFieldsValue({
        level: data.length + 1,
        total_count: 1
      });
    }
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    setImageUrl(record.image || '');
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    if (isNew) {
      // 新建模式下，直接从本地数据删除
      const newData = data.filter(item => item.id !== id);
      setData(newData);
      // 通知父组件更新
      if (onUpdate) {
        onUpdate({ prizes: newData });
      }
      message.success('删除成功');
    } else {
      try {
        await deletePrize(id);
        message.success('删除成功');
        loadData();
        onUpdate?.();
      } catch (error) {
        console.error('删除失败:', error);
      }
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      // 添加图片 URL
      const prizeData = {
        ...values,
        image: imageUrl
      };
      
      if (isNew) {
        // 新建模式下，添加到本地数据
        const newPrize = {
          id: `temp_${Date.now()}`,
          ...prizeData,
          remaining_count: prizeData.total_count
        };
        
        if (editingId) {
          // 编辑
          const newData = data.map(item => 
            item.id === editingId ? { ...item, ...prizeData } : item
          );
          setData(newData);
          // 通知父组件更新
          if (onUpdate) {
            onUpdate({ prizes: newData });
          }
          message.success('更新成功');
        } else {
          // 新增
          const newData = [...data, newPrize];
          setData(newData);
          // 通知父组件更新
          if (onUpdate) {
            onUpdate({ prizes: newData });
          }
          message.success('添加成功');
        }
      } else {
        // 正常模式，调用 API
        if (editingId) {
          await updatePrize(editingId, prizeData);
          message.success('更新成功');
        } else {
          await createPrize(activityId, prizeData);
          message.success('创建成功');
        }
        loadData();
        onUpdate?.();
      }

      setModalVisible(false);
      setImageUrl('');
    } catch (error) {
      console.error('提交失败:', error);
    }
  };

  // 上传图片
  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    setUploading(true);
    
    try {
      const res = await uploadPrizeImage(file);
      
      if (res.data.success) {
        setImageUrl(res.data.data.url);
        form.setFieldsValue({ image: res.data.data.url });
        message.success('上传成功');
        onSuccess(res.data.data);
      } else {
        message.error(res.data.message || '上传失败');
        onError(new Error(res.data.message));
      }
    } catch (error) {
      console.error('上传失败:', error);
      message.error(error.response?.data?.message || '上传失败');
      onError(error);
    } finally {
      setUploading(false);
    }
  };

  const columns = [
    {
      title: '奖品图片',
      dataIndex: 'image',
      width: 100,
      render: (image) => image ? (
        <Image
          src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${image}`}
          alt="奖品"
          width={60}
          height={60}
          style={{ objectFit: 'cover' }}
        />
      ) : (
        <div style={{ width: 60, height: 60, background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
          无图片
        </div>
      )
    },
    {
      title: '奖品名称',
      dataIndex: 'name',
      width: 200
    },
    {
      title: '等级',
      dataIndex: 'level',
      width: 80,
      sorter: (a, b) => a.level - b.level
    },
    {
      title: '总数量',
      dataIndex: 'total_count',
      width: 100
    },
    {
      title: '剩余数量',
      dataIndex: 'remaining_count',
      width: 100
    },
    {
      title: '已抽出',
      key: 'drawn',
      width: 100,
      render: (_, record) => record.total_count - record.remaining_count
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          添加奖品
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={false}
      />

      <Modal
        title={editingId ? '编辑奖品' : '添加奖品'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="奖品名称"
            rules={[{ required: true, message: '请输入奖品名称' }]}
          >
            <Input placeholder="例如：iPhone 15 Pro" />
          </Form.Item>

          <Form.Item
            name="level"
            label="奖品等级"
            rules={[{ required: true, message: '请输入奖品等级' }]}
            tooltip="数字越小等级越高，1为特等奖"
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="total_count"
            label="奖品数量"
            rules={[{ required: true, message: '请输入奖品数量' }]}
          >
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="image"
            label="奖品图片"
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              <Upload
                customRequest={handleUpload}
                showUploadList={false}
                accept="image/*"
                disabled={uploading}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  {uploading ? '上传中...' : '上传图片'}
                </Button>
              </Upload>
              {imageUrl && (
                <Image
                  src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${imageUrl}`}
                  alt="奖品预览"
                  width={200}
                  style={{ marginTop: 8 }}
                />
              )}
              <Input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="或直接输入图片路径"
                style={{ marginTop: 8 }}
              />
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default PrizeManagement;
